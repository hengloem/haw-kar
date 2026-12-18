// ============================================================================
// Google Apps Script Backend for E-Engagement & Wedding Invitation System
// Spreadsheet ID: 19GQ13gmuVoamT-EH3DQSeaBnr1AV67C8yXNfT38D6Ck
//
// Tabs & Columns Mapping:
// 1. "Sheet" (Guests & Wishes):
//    A(1): gid | B(2): title | C(3): name | D(4): opened_at | E(5): rsvp |
//    F(6): pax | G(7): note  | H(8): url  | I(9): qr_generated | J(10): is_invited |
//    K(11): message | L(12): planId | M(13): phone | N(14): side | O(15): tableId | P(16): likes
//
// 2. "Plans" (Event Plans):
//    A: id | B: userId | C: title | D: eventType | E: date | F: time | G: lunarDate |
//    H: location | I: googleMapsUrl | J: brideName | K: groomName | L: groomParentsJson |
//    M: brideParentsJson | N: templateId | O: customizationJson | P: targetBudgetUSD | Q: createdAt
//
// 3. "Gifts" (Wedding & Engagement Gift Ledger - បញ្ជីចងដៃ):
//    A: id | B: planId | C: receiptNo | D: guestTitle | E: guestName | F: side |
//    G: amountUSD | H: amountKHR | I: paymentMethod | J: thanked | K: notes | L: timestamp | M: guestId
//
// 4. "Budget" (Budget Line Items):
//    A: id | B: planId | C: categoryId | D: titleKm | E: titleEn | F: estimatedUSD |
//    G: actualUSD | H: paidUSD | I: status | J: vendor | K: dueDate | L: notes
//
// 5. "BudgetCategories" (Budget Category Allocations):
//    A: id | B: planId | C: nameKm | D: nameEn | E: icon | F: color | G: allocatedUSD
//
// 6. "Planning" (Timeline, Checklist, Vendors, Seating per Plan):
//    A: planId | B: timelineJson | C: checklistJson | D: vendorsJson | E: seatingJson | F: updatedAt
//
// 7. "Users" (User Accounts & Preferences):
//    A: id | B: name | C: email | D: phone | E: tier | F: maxEvents | G: role |
//    H: partnerName | I: telegramUsername | J: location | K: bio | L: preferencesJson |
//    M: joinedDate | N: createdAt
// ============================================================================

const SPREADSHEET_ID = '19GQ13gmuVoamT-EH3DQSeaBnr1AV67C8yXNfT38D6Ck';
const DEFAULT_PLAN_ID = 'plan_hl_engagement_2026';

// ===== Helper to return JSON or JSONP =====
function json(obj, callback) {
  const output = callback
    ? callback + '(' + JSON.stringify(obj) + ')'
    : JSON.stringify(obj);

  return ContentService
    .createTextOutput(output)
    .setMimeType(callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

// ===== Helper to safely parse JSON =====
function safeJsonParse(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}

// ===== Helper to get or create a sheet tab with headers =====
function getOrCreateSheet(ss, tabName, headers) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet && tabName === 'Sheet') {
    sheet = ss.getSheets()[0];
  }
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  } else if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sheet;
}

// ===== Read rows from a sheet as 2D array (excluding header) =====
function getSheetDataRows(sheet, numCols) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const cols = Math.max(numCols, sheet.getLastColumn());
  return sheet.getRange(2, 1, lastRow - 1, cols).getValues();
}

// ===== Upsert a row by ID in Column A (or composite key) =====
function upsertRowByColA(sheet, idValue, rowValues) {
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(v => String(v));
    const idx = ids.indexOf(String(idValue));
    if (idx >= 0) {
      sheet.getRange(idx + 2, 1, 1, rowValues.length).setValues([rowValues]);
      return idx + 2;
    }
  }
  sheet.appendRow(rowValues);
  return sheet.getLastRow();
}

// ===== Delete row by ID in Column A =====
function deleteRowByColA(sheet, idValue) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(v => String(v));
  const idx = ids.indexOf(String(idValue));
  if (idx >= 0) {
    sheet.deleteRow(idx + 2);
    return true;
  }
  return false;
}

// ===== Mappers from Sheet Rows to Models =====
function mapGuestRow(row) {
  return {
    gid: String(row[0] || ''),
    title: String(row[1] || ''),
    name: String(row[2] || ''),
    opened_at: row[3] || null,
    rsvp: String(row[4] || ''),
    pax: Number(row[5] || 0),
    note: String(row[6] || ''),
    url: String(row[7] || ''),
    qr_generated: String(row[8] || 'no'),
    is_invited: String(row[9] || 'no'),
    message: String(row[10] || ''),
    planId: String(row[11] || DEFAULT_PLAN_ID),
    phone: String(row[12] || ''),
    side: String(row[13] || 'groom'),
    tableId: String(row[14] || ''),
    likes: Number(row[15] || 0),
    generated: row[8] === 'yes'
  };
}

function mapPlanRow(row) {
  return {
    id: String(row[0] || ''),
    userId: String(row[1] || 'usr_heng_loem'),
    title: String(row[2] || ''),
    eventType: String(row[3] || 'engagement'),
    date: String(row[4] || ''),
    time: String(row[5] || '08:00'),
    lunarDate: String(row[6] || ''),
    location: String(row[7] || ''),
    googleMapsUrl: String(row[8] || ''),
    brideName: String(row[9] || ''),
    groomName: String(row[10] || ''),
    groomParents: safeJsonParse(row[11], { father: '', mother: '' }),
    brideParents: safeJsonParse(row[12], { father: '', mother: '' }),
    templateId: String(row[13] || 'khmer-royal-gold'),
    customization: safeJsonParse(row[14], {}),
    targetBudgetUSD: Number(row[15] || 5000),
    createdAt: String(row[16] || new Date().toISOString())
  };
}

function mapGiftRow(row) {
  return {
    id: String(row[0] || ''),
    planId: String(row[1] || DEFAULT_PLAN_ID),
    receiptNo: String(row[2] || ''),
    guestTitle: String(row[3] || ''),
    guestName: String(row[4] || ''),
    side: String(row[5] || 'mutual'),
    amountUSD: Number(row[6] || 0),
    amountKHR: Number(row[7] || 0),
    paymentMethod: String(row[8] || 'Cash USD'),
    thanked: String(row[9]).toLowerCase() === 'true' || row[9] === true,
    notes: String(row[10] || ''),
    timestamp: String(row[11] || new Date().toISOString()),
    guestId: String(row[12] || '')
  };
}

function mapBudgetItemRow(row) {
  return {
    id: String(row[0] || ''),
    planId: String(row[1] || DEFAULT_PLAN_ID),
    categoryId: String(row[2] || 'misc'),
    titleKm: String(row[3] || ''),
    titleEn: String(row[4] || ''),
    estimatedUSD: Number(row[5] || 0),
    actualUSD: Number(row[6] || 0),
    paidUSD: Number(row[7] || 0),
    status: String(row[8] || 'pending'),
    vendor: String(row[9] || ''),
    dueDate: String(row[10] || ''),
    notes: String(row[11] || '')
  };
}

function mapBudgetCategoryRow(row) {
  return {
    id: String(row[0] || ''),
    planId: String(row[1] || DEFAULT_PLAN_ID),
    nameKm: String(row[2] || ''),
    nameEn: String(row[3] || ''),
    icon: String(row[4] || 'fa-coins'),
    color: String(row[5] || '#64748b'),
    allocatedUSD: Number(row[6] || 0)
  };
}

function mapUserRow(row) {
  return {
    id: String(row[0] || ''),
    name: String(row[1] || ''),
    email: String(row[2] || ''),
    phone: String(row[3] || ''),
    tier: String(row[4] || 'free'),
    maxEvents: Number(row[5] || 3),
    role: String(row[6] || 'groom'),
    partnerName: String(row[7] || ''),
    telegramUsername: String(row[8] || ''),
    location: String(row[9] || ''),
    bio: String(row[10] || ''),
    preferences: safeJsonParse(row[11], {}),
    joinedDate: String(row[12] || ''),
    createdAt: String(row[13] || '')
  };
}

// ===== Handle GET requests (JSON & JSONP) =====
function doGet(e) {
  try {
    if (!e || !e.parameter) {
      return json({ success: true, message: 'E-Engagement Google Sheets API is running' });
    }

    const callback = e.parameter.callback || null;
    const gid = e.parameter.gid || null;
    const type = e.parameter.type || null;
    const planId = e.parameter.planId || null;

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const guestSheet = getOrCreateSheet(ss, 'Sheet', [
      'gid', 'title', 'name', 'opened_at', 'rsvp', 'pax', 'note', 'url',
      'qr_generated', 'is_invited', 'message', 'planId', 'phone', 'side', 'tableId', 'likes'
    ]);

    // ===== GET ALL APP DATA (Single Bootstrap Sync) =====
    if (type === 'get_all_app_data') {
      const plansSheet = getOrCreateSheet(ss, 'Plans', []);
      const giftsSheet = getOrCreateSheet(ss, 'Gifts', []);
      const budgetSheet = getOrCreateSheet(ss, 'Budget', []);
      const catsSheet = getOrCreateSheet(ss, 'BudgetCategories', []);
      const planningSheet = getOrCreateSheet(ss, 'Planning', []);
      const usersSheet = getOrCreateSheet(ss, 'Users', []);

      const plans = getSheetDataRows(plansSheet, 17).filter(r => r[0]).map(mapPlanRow);
      const gifts = getSheetDataRows(giftsSheet, 13).filter(r => r[0]).map(mapGiftRow);
      const budgetItems = getSheetDataRows(budgetSheet, 12).filter(r => r[0]).map(mapBudgetItemRow);
      const budgetCategories = getSheetDataRows(catsSheet, 7).filter(r => r[0]).map(mapBudgetCategoryRow);
      const users = getSheetDataRows(usersSheet, 14).filter(r => r[0]).map(mapUserRow);

      const planningRows = getSheetDataRows(planningSheet, 6).filter(r => r[0]);
      const planningMap = {};
      planningRows.forEach(r => {
        planningMap[String(r[0])] = {
          planId: String(r[0]),
          timeline: safeJsonParse(r[1], null),
          checklist: safeJsonParse(r[2], null),
          vendors: safeJsonParse(r[3], null),
          seating: safeJsonParse(r[4], null),
          updatedAt: String(r[5] || '')
        };
      });

      return json({
        success: true,
        plans: plans,
        gifts: gifts,
        budgetItems: budgetItems,
        budgetCategories: budgetCategories,
        planning: planningMap,
        users: users
      }, callback);
    }

    // ===== GET PLANS =====
    if (type === 'get_plans') {
      const plansSheet = getOrCreateSheet(ss, 'Plans', []);
      const plans = getSheetDataRows(plansSheet, 17).filter(r => r[0]).map(mapPlanRow);
      return json({ success: true, plans: plans }, callback);
    }

    // ===== GET GIFTS =====
    if (type === 'get_gifts') {
      const giftsSheet = getOrCreateSheet(ss, 'Gifts', []);
      let gifts = getSheetDataRows(giftsSheet, 13).filter(r => r[0]).map(mapGiftRow);
      if (planId) {
        gifts = gifts.filter(g => g.planId === planId || (!g.planId && planId === DEFAULT_PLAN_ID));
      }
      return json({ success: true, gifts: gifts }, callback);
    }

    // ===== GET BUDGET =====
    if (type === 'get_budget') {
      const budgetSheet = getOrCreateSheet(ss, 'Budget', []);
      const catsSheet = getOrCreateSheet(ss, 'BudgetCategories', []);
      let items = getSheetDataRows(budgetSheet, 12).filter(r => r[0]).map(mapBudgetItemRow);
      let categories = getSheetDataRows(catsSheet, 7).filter(r => r[0]).map(mapBudgetCategoryRow);
      if (planId) {
        items = items.filter(i => i.planId === planId || (!i.planId && planId === DEFAULT_PLAN_ID));
        categories = categories.filter(c => c.planId === planId || (!c.planId && planId === DEFAULT_PLAN_ID));
      }
      return json({ success: true, items: items, categories: categories }, callback);
    }

    // ===== GET PLANNING =====
    if (type === 'get_planning') {
      const targetPlan = planId || DEFAULT_PLAN_ID;
      const planningSheet = getOrCreateSheet(ss, 'Planning', []);
      const rows = getSheetDataRows(planningSheet, 6).filter(r => String(r[0]) === targetPlan);
      if (rows.length > 0) {
        const r = rows[0];
        return json({
          success: true,
          planning: {
            planId: String(r[0]),
            timeline: safeJsonParse(r[1], null),
            checklist: safeJsonParse(r[2], null),
            vendors: safeJsonParse(r[3], null),
            seating: safeJsonParse(r[4], null),
            updatedAt: String(r[5] || '')
          }
        }, callback);
      }
      return json({ success: true, planning: null }, callback);
    }

    // ===== GET USERS =====
    if (type === 'get_users') {
      const usersSheet = getOrCreateSheet(ss, 'Users', []);
      const users = getSheetDataRows(usersSheet, 14).filter(r => r[0]).map(mapUserRow);
      return json({ success: true, users: users }, callback);
    }

    // ===== GET ALL GUESTS =====
    if (type === 'get_all_guest') {
      const data = getSheetDataRows(guestSheet, 16);
      const guests = data
        .filter(row => row[2] && row[2].toString().trim() !== '')
        .filter(row => {
          if (!planId) return true;
          const rPlan = row[11] ? row[11].toString().trim() : '';
          return rPlan === planId || (!rPlan && planId === DEFAULT_PLAN_ID);
        })
        .map(mapGuestRow)
        .sort((a, b) => {
          const dateA = a.opened_at ? new Date(a.opened_at) : new Date(0);
          const dateB = b.opened_at ? new Date(b.opened_at) : new Date(0);
          return dateB - dateA;
        });

      return json({
        success: true,
        guests: guests,
        count: guests.length,
        totalRows: data.length
      }, callback);
    }

    // ===== GET ALL MESSAGES / WISHES =====
    if (type === 'get_all_messages') {
      const data = getSheetDataRows(guestSheet, 16);
      const messages = data
        .filter(row => row[6] && row[6].toString().trim() !== '')
        .filter(row => {
          if (!planId) return true;
          const rPlan = row[11] ? row[11].toString().trim() : '';
          return rPlan === planId || (!rPlan && planId === DEFAULT_PLAN_ID);
        })
        .map(row => ({
          id: String(row[0] || ''),
          gid: String(row[0] || ''),
          planId: String(row[11] || DEFAULT_PLAN_ID),
          title: String(row[1] || ''),
          name: String(row[2] || ''),
          rsvp: String(row[4] || ''),
          pax: String(row[5] || '0'),
          note: String(row[6] || ''),
          timestamp: row[3] || null,
          url: String(row[7] || ''),
          qr_generated: String(row[8] || ''),
          is_invited: String(row[9] || ''),
          message: String(row[10] || ''),
          side: String(row[13] || 'groom'),
          likes: Number(row[15] || 0)
        }))
        .sort((a, b) => {
          const dateA = a.timestamp ? new Date(a.timestamp) : new Date(0);
          const dateB = b.timestamp ? new Date(b.timestamp) : new Date(0);
          return dateB - dateA;
        });

      return json({
        success: true,
        messages: messages,
        count: messages.length,
        totalRows: data.length
      }, callback);
    }

    // ===== GET DEFAULT MESSAGE =====
    if (type === 'get_default_message') {
      return json({
        success: true,
        defaultMessage: getDefaultMessage()
      }, callback);
    }

    // ===== SINGLE GUEST QUERIES BY GID =====
    if (!gid) {
      return json({ success: false, error: 'Missing gid parameter' }, callback);
    }

    const lastRow = guestSheet.getLastRow();
    if (lastRow < 2) {
      return json({ success: false, error: 'No data in sheet' }, callback);
    }

    const gidValues = guestSheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(v => String(v));
    const rowIndex = gidValues.indexOf(String(gid)) + 2;

    if (rowIndex < 2) {
      return json({ success: false, error: 'INVALID_GUEST' }, callback);
    }

    if (type === 'get') {
      const row = guestSheet.getRange(rowIndex, 1, 1, 16).getValues()[0];
      return json({
        success: true,
        guest: mapGuestRow(row)
      }, callback);
    }

    if (type === 'check_rsvp') {
      const rsvpData = guestSheet.getRange(rowIndex, 5, 1, 3).getValues()[0];
      if (rsvpData[0]) {
        return json({
          success: true,
          rsvp: {
            attendance: rsvpData[0],
            pax: rsvpData[1] || '0',
            note: rsvpData[2] || ''
          }
        }, callback);
      }
      return json({ success: true, rsvp: null }, callback);
    }

    if (type === 'rsvp_detail') {
      const values = guestSheet.getRange(rowIndex, 2, 1, 6).getValues()[0];
      return json({
        success: true,
        rsvp_detail: {
          title: values[0] || '',
          name: values[1] || '',
          opened_at: values[2] || null,
          rsvp: values[3] || '',
          pax: Number(values[4] || 0),
          note: values[5] || ''
        }
      }, callback);
    }

    return json({ success: false, error: 'Unknown type: ' + type }, callback);
  } catch (error) {
    const callback = e && e.parameter ? e.parameter.callback : null;
    return json({ success: false, error: error.message }, callback);
  }
}

// ===== Handle POST requests =====
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    if (!e || !e.postData) {
      return json({ success: false, error: 'No data received' });
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const data = JSON.parse(e.postData.contents);
    const type = data.type;

    // ========================================================================
    // 1. PLANS OPERATIONS ("Plans" tab)
    // ========================================================================
    if (type === 'save_plan') {
      const sheet = getOrCreateSheet(ss, 'Plans', [
        'id', 'userId', 'title', 'eventType', 'date', 'time', 'lunarDate',
        'location', 'googleMapsUrl', 'brideName', 'groomName', 'groomParentsJson',
        'brideParentsJson', 'templateId', 'customizationJson', 'targetBudgetUSD', 'createdAt'
      ]);
      const p = data.plan;
      const row = [
        p.id,
        p.userId || 'usr_heng_loem',
        p.title || '',
        p.eventType || 'engagement',
        p.date || '',
        p.time || '08:00',
        p.lunarDate || '',
        p.location || '',
        p.googleMapsUrl || '',
        p.brideName || '',
        p.groomName || '',
        JSON.stringify(p.groomParents || { father: '', mother: '' }),
        JSON.stringify(p.brideParents || { father: '', mother: '' }),
        p.templateId || 'khmer-royal-gold',
        JSON.stringify(p.customization || {}),
        Number(p.targetBudgetUSD || 0),
        p.createdAt || new Date().toISOString()
      ];
      upsertRowByColA(sheet, p.id, row);
      return json({ success: true, id: p.id });
    }

    if (type === 'delete_plan') {
      const sheet = getOrCreateSheet(ss, 'Plans', []);
      deleteRowByColA(sheet, data.planId);
      return json({ success: true });
    }

    // ========================================================================
    // 2. GIFTS OPERATIONS ("Gifts" tab)
    // ========================================================================
    if (type === 'save_gift') {
      const sheet = getOrCreateSheet(ss, 'Gifts', [
        'id', 'planId', 'receiptNo', 'guestTitle', 'guestName', 'side',
        'amountUSD', 'amountKHR', 'paymentMethod', 'thanked', 'notes', 'timestamp', 'guestId'
      ]);
      const g = data.gift;
      const row = [
        g.id,
        g.planId || DEFAULT_PLAN_ID,
        g.receiptNo || '',
        g.guestTitle || '',
        g.guestName || '',
        g.side || 'mutual',
        Number(g.amountUSD || 0),
        Number(g.amountKHR || 0),
        g.paymentMethod || 'Cash USD',
        g.thanked ? 'true' : 'false',
        g.notes || '',
        g.timestamp || new Date().toISOString(),
        g.guestId || ''
      ];
      upsertRowByColA(sheet, g.id, row);
      return json({ success: true, id: g.id });
    }

    if (type === 'delete_gift') {
      const sheet = getOrCreateSheet(ss, 'Gifts', []);
      deleteRowByColA(sheet, data.id);
      return json({ success: true });
    }

    // ========================================================================
    // 3. BUDGET OPERATIONS ("Budget" & "BudgetCategories" tabs)
    // ========================================================================
    if (type === 'save_budget_item') {
      const sheet = getOrCreateSheet(ss, 'Budget', [
        'id', 'planId', 'categoryId', 'titleKm', 'titleEn',
        'estimatedUSD', 'actualUSD', 'paidUSD', 'status', 'vendor', 'dueDate', 'notes'
      ]);
      const item = data.item;
      const row = [
        item.id,
        data.planId || item.planId || DEFAULT_PLAN_ID,
        item.categoryId || 'misc',
        item.titleKm || '',
        item.titleEn || '',
        Number(item.estimatedUSD || 0),
        Number(item.actualUSD || 0),
        Number(item.paidUSD || 0),
        item.status || 'pending',
        item.vendor || '',
        item.dueDate || '',
        item.notes || ''
      ];
      upsertRowByColA(sheet, item.id, row);
      return json({ success: true, id: item.id });
    }

    if (type === 'delete_budget_item') {
      const sheet = getOrCreateSheet(ss, 'Budget', []);
      deleteRowByColA(sheet, data.id);
      return json({ success: true });
    }

    if (type === 'save_budget_categories') {
      const sheet = getOrCreateSheet(ss, 'BudgetCategories', [
        'id', 'planId', 'nameKm', 'nameEn', 'icon', 'color', 'allocatedUSD'
      ]);
      const targetPlan = data.planId || DEFAULT_PLAN_ID;
      const categories = data.categories || [];
      const lastRow = sheet.getLastRow();
      const existingRows = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, 7).getValues() : [];

      categories.forEach(cat => {
        const rowData = [
          cat.id,
          targetPlan,
          cat.nameKm || '',
          cat.nameEn || '',
          cat.icon || 'fa-coins',
          cat.color || '#64748b',
          Number(cat.allocatedUSD || 0)
        ];
        const matchIdx = existingRows.findIndex(r => String(r[0]) === String(cat.id) && String(r[1]) === String(targetPlan));
        if (matchIdx >= 0) {
          sheet.getRange(matchIdx + 2, 1, 1, 7).setValues([rowData]);
        } else {
          sheet.appendRow(rowData);
        }
      });
      return json({ success: true });
    }

    // ========================================================================
    // 4. PLANNING OPERATIONS ("Planning" tab)
    // ========================================================================
    if (type === 'save_planning') {
      const sheet = getOrCreateSheet(ss, 'Planning', [
        'planId', 'timelineJson', 'checklistJson', 'vendorsJson', 'seatingJson', 'updatedAt'
      ]);
      const targetPlan = data.planId || DEFAULT_PLAN_ID;
      const lastRow = sheet.getLastRow();
      let existingRow = [targetPlan, '[]', '[]', '[]', '[]', new Date().toISOString()];
      let rowIndex = -1;

      if (lastRow >= 2) {
        const rows = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
        const idx = rows.findIndex(r => String(r[0]) === String(targetPlan));
        if (idx >= 0) {
          rowIndex = idx + 2;
          existingRow = rows[idx];
        }
      }

      const updatedRow = [
        targetPlan,
        data.timeline !== undefined ? JSON.stringify(data.timeline) : existingRow[1],
        data.checklist !== undefined ? JSON.stringify(data.checklist) : existingRow[2],
        data.vendors !== undefined ? JSON.stringify(data.vendors) : existingRow[3],
        data.seating !== undefined ? JSON.stringify(data.seating) : existingRow[4],
        new Date().toISOString()
      ];

      if (rowIndex >= 2) {
        sheet.getRange(rowIndex, 1, 1, 6).setValues([updatedRow]);
      } else {
        sheet.appendRow(updatedRow);
      }
      return json({ success: true, planId: targetPlan });
    }

    // ========================================================================
    // 5. USERS OPERATIONS ("Users" tab)
    // ========================================================================
    if (type === 'save_user') {
      const sheet = getOrCreateSheet(ss, 'Users', [
        'id', 'name', 'email', 'phone', 'tier', 'maxEvents', 'role',
        'partnerName', 'telegramUsername', 'location', 'bio', 'preferencesJson', 'joinedDate', 'createdAt'
      ]);
      const u = data.user;
      const row = [
        u.id,
        u.name || '',
        u.email || '',
        u.phone || '',
        u.tier || 'free',
        Number(u.maxEvents || 3),
        u.role || 'groom',
        u.partnerName || '',
        u.telegramUsername || '',
        u.location || '',
        u.bio || '',
        JSON.stringify(u.preferences || {}),
        u.joinedDate || '',
        u.createdAt || new Date().toISOString()
      ];
      upsertRowByColA(sheet, u.id, row);
      return json({ success: true, id: u.id });
    }

    // ========================================================================
    // 6. GUESTS & WISHES OPERATIONS ("Sheet" tab)
    // ========================================================================
    const guestSheet = getOrCreateSheet(ss, 'Sheet', [
      'gid', 'title', 'name', 'opened_at', 'rsvp', 'pax', 'note', 'url',
      'qr_generated', 'is_invited', 'message', 'planId', 'phone', 'side', 'tableId', 'likes'
    ]);

    if (type === 'add_guest') {
      const newGid = data.gid || 'G' + Date.now();
      const newRow = [
        newGid,
        data.title || '',
        data.name || '',
        data.opened_at || null,
        data.rsvp || 'pending',
        data.pax !== undefined ? Number(data.pax) : 1,
        data.note || '',
        data.url || 'https://engagement.loemheng.com/?gid=' + newGid,
        data.qr_generated || 'no',
        data.is_invited || 'no',
        data.message || '',
        data.planId || DEFAULT_PLAN_ID,
        data.phone || '',
        data.side || 'groom',
        data.tableId || '',
        Number(data.likes || 0)
      ];
      upsertRowByColA(guestSheet, newGid, newRow);
      return json({ success: true, message: 'Guest added', gid: newGid });
    }

    if (type === 'update_default_message') {
      const props = PropertiesService.getScriptProperties();
      props.setProperty('DEFAULT_MESSAGE', data.message);
      return json({ success: true, message: 'Default message updated' });
    }

    const lastRow = guestSheet.getLastRow();
    if (lastRow < 2) {
      return json({ success: false, error: 'No data in sheet' });
    }

    const gidValues = guestSheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().map(v => String(v));

    // Batch guest updates (e.g., tableId, side, is_invited)
    if (type === 'batch_patch_guests') {
      const gids = (data.gids || []).map(String);
      const patch = data.patch || {};
      let updatedCount = 0;
      gids.forEach(gid => {
        const idx = gidValues.indexOf(gid);
        if (idx >= 0) {
          const r = idx + 2;
          if (patch.is_invited !== undefined) guestSheet.getRange(r, 10).setValue(patch.is_invited);
          if (patch.side !== undefined) guestSheet.getRange(r, 14).setValue(patch.side);
          if (patch.tableId !== undefined) guestSheet.getRange(r, 15).setValue(patch.tableId);
          updatedCount++;
        }
      });
      return json({ success: true, updated: updatedCount });
    }

    if (type === 'batch_update_message' || type === 'copy_message_to_guests') {
      const defaultMessage = data.message || getDefaultMessage();
      const guestIds = (data.guests || []).map(String);
      let updated = 0;

      if (guestIds.length === 0 && type === 'batch_update_message') {
        for (let i = 0; i < gidValues.length; i++) {
          const row = i + 2;
          const currentMessage = guestSheet.getRange(row, 11).getValue();
          if (!currentMessage || data.force) {
            const guestTitle = guestSheet.getRange(row, 2).getValue() || '';
            const guestName = guestSheet.getRange(row, 3).getValue() || '';
            const personalizedMessage = defaultMessage
              .replace(/{title}/g, guestTitle)
              .replace(/{name}/g, guestName)
              .replace(/{gid}/g, gidValues[i]);
            guestSheet.getRange(row, 11).setValue(personalizedMessage);
            updated++;
          }
        }
      } else {
        for (const gid of guestIds) {
          const idx = gidValues.indexOf(gid) + 2;
          if (idx >= 2) {
            const guestTitle = guestSheet.getRange(idx, 2).getValue() || '';
            const guestName = guestSheet.getRange(idx, 3).getValue() || '';
            const personalizedMessage = defaultMessage
              .replace(/{title}/g, guestTitle)
              .replace(/{name}/g, guestName)
              .replace(/{gid}/g, gid);
            guestSheet.getRange(idx, 11).setValue(personalizedMessage);
            updated++;
          }
        }
      }
      return json({ success: true, message: updated + ' guests updated with default message' });
    }

    const rowIndex = gidValues.indexOf(String(data.gid)) + 2;

    // If submitting a new standalone wish that doesn't match an existing guest row, append it
    if (rowIndex < 2 && type === 'rsvp') {
      const newWishGid = data.gid || 'wish_' + Date.now();
      guestSheet.appendRow([
        newWishGid,
        data.title || '',
        data.name || 'ភ្ញៀវកិត្តិយស',
        new Date(),
        data.rsvp || 'yes',
        Number(data.pax || 1),
        data.note || '',
        '',
        'no',
        'yes',
        '',
        data.planId || DEFAULT_PLAN_ID,
        data.phone || '',
        data.side || 'mutual',
        '',
        Number(data.likes || 1)
      ]);
      return json({ success: true, gid: newWishGid });
    }

    if (rowIndex < 2) {
      return json({ success: false, error: 'INVALID_GUEST' });
    }

    if (type === 'open') {
      guestSheet.getRange(rowIndex, 4).setValue(new Date());
    } else if (type === 'rsvp') {
      guestSheet.getRange(rowIndex, 5, 1, 3).setValues([[data.rsvp, data.pax, data.note]]);
      if (data.planId) guestSheet.getRange(rowIndex, 12).setValue(data.planId);
      if (data.side) guestSheet.getRange(rowIndex, 14).setValue(data.side);
    } else if (type === 'update_generated') {
      guestSheet.getRange(rowIndex, 9).setValue(data.generated ? 'yes' : 'no');
    } else if (type === 'update_invited') {
      guestSheet.getRange(rowIndex, 10).setValue(data.is_invited ? 'yes' : 'no');
    } else if (type === 'update_message') {
      guestSheet.getRange(rowIndex, 11).setValue(data.message);
    } else if (type === 'update_wish_likes') {
      guestSheet.getRange(rowIndex, 16).setValue(Number(data.likes || 0));
    } else if (type === 'update_guest') {
      if (data.title !== undefined) guestSheet.getRange(rowIndex, 2).setValue(data.title);
      if (data.name !== undefined) guestSheet.getRange(rowIndex, 3).setValue(data.name);
      if (data.rsvp !== undefined) guestSheet.getRange(rowIndex, 5).setValue(data.rsvp);
      if (data.pax !== undefined) guestSheet.getRange(rowIndex, 6).setValue(Number(data.pax));
      if (data.note !== undefined) guestSheet.getRange(rowIndex, 7).setValue(data.note);
      if (data.url !== undefined) guestSheet.getRange(rowIndex, 8).setValue(data.url);
      if (data.is_invited !== undefined) guestSheet.getRange(rowIndex, 10).setValue(data.is_invited);
      if (data.message !== undefined) guestSheet.getRange(rowIndex, 11).setValue(data.message);
      if (data.planId !== undefined) guestSheet.getRange(rowIndex, 12).setValue(data.planId);
      if (data.phone !== undefined) guestSheet.getRange(rowIndex, 13).setValue(data.phone);
      if (data.side !== undefined) guestSheet.getRange(rowIndex, 14).setValue(data.side);
      if (data.tableId !== undefined) guestSheet.getRange(rowIndex, 15).setValue(data.tableId);
    } else if (type === 'delete_guest') {
      guestSheet.deleteRow(rowIndex);
      return json({ success: true, message: 'Guest deleted' });
    }

    return json({ success: true });
  } catch (error) {
    return json({ success: false, error: error.message });
  } finally {
    lock.releaseLock();
  }
}

// ===== Get Default Message =====
function getDefaultMessage() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty('DEFAULT_MESSAGE');
  if (saved) return saved;

  return `សួស្តី {title} {name}! 

សូមគោរពអញ្ជើញ ចូលរួមជាភ្ញៀវកិត្តយសក្នុងពិធីសិរីមង្គលពីធីភ្ជាប់ពាក្យ របស់យើងខ្ញុំ 🥂💍👰♀️🤵♂️

💌 ធៀបអេឡិចត្រូនិច https://engagement.loemheng.com/?gid={gid}

🗓️ ថ្ងៃទី១ ខែមីនា ឆ្នាំ២០២៦

📌 ទីតាំងកម្មវិធី : គេហដ្ឋានខាងស្រី ភូមិអន្លង់ពីរ ឃុំត្រពាំងធំ ស្រុកប្រាសាទបាគង ខេត្ដសៀមរាប

📍 Google Map: https://maps.app.goo.gl/9e1QWZQr4gvRi6U17

ជួបគ្នាថ្ងៃអាទិត្យ សូមអរគុណ ។ 🙏🏻`;
}
