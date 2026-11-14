// ============================================================================
// Google Apps Script Backend for E-Engagement & Wedding Invitation System
// Spreadsheet ID: 19GQ13gmuVoamT-EH3DQSeaBnr1AV67C8yXNfT38D6Ck
//
// Columns Mapping:
//   Column A (1):  gid           - Unique Guest ID
//   Column B (2):  title         - Honorific / Title (ឯកឧត្តម, លោកជំទាវ, លោក, អ្នកស្រី...)
//   Column C (3):  name          - Guest Full Name
//   Column D (4):  opened_at     - Timestamp when guest opened invitation
//   Column E (5):  rsvp          - RSVP Status ('yes', 'no', 'pending')
//   Column F (6):  pax           - Number of attendees
//   Column G (7):  note          - Congratulatory blessing / wish
//   Column H (8):  url           - Direct personalized invitation link
//   Column I (9):  qr_generated  - 'yes' or 'no'
//   Column J (10): is_invited    - 'yes' or 'no'
//   Column K (11): message       - Personalized invitation message
// ============================================================================

// ===== Helper to return JSON or JSONP =====
function json(obj, callback) {
  const output = callback 
    ? callback + '(' + JSON.stringify(obj) + ')'
    : JSON.stringify(obj);
  
  return ContentService
    .createTextOutput(output)
    .setMimeType(callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

// ===== Handle GET requests (for JSONP) =====
function doGet(e) {
  try {
    if (!e || !e.parameter) {
      return json({ success: true, message: 'API is running' });
    }

    const callback = e.parameter.callback || null;
    const gid = e.parameter.gid || null;
    const type = e.parameter.type || null;

    const SPREADSHEET_ID = '19GQ13gmuVoamT-EH3DQSeaBnr1AV67C8yXNfT38D6Ck';
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheets()[0];
    
    if (!sheet) return json({ success: false, error: 'Sheet not found' }, callback);

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return json({ success: false, error: 'No data in sheet' }, callback);
    }

    // ===== GET ALL GUESTS =====
    if (type === 'get_all_guest') {
      // Get ALL columns: A=GID, B=title, C=name, D=opened_at, E=rsvp, F=pax, G=note, H=url, I=qr_generated, J=is_invited, K=message
      const data = sheet.getRange(2, 1, lastRow - 1, 11).getValues();

      const guests = data
        .filter(row => row[2] && row[2].toString().trim() !== '') // must have Name (column C)
        .map(row => ({
          gid: row[0] || '',
          title: row[1] || '',
          name: row[2] || '',
          opened_at: row[3] || null,
          rsvp: row[4] || '',
          pax: Number(row[5] || 0),
          note: row[6] || '',
          url: row[7] || '',                                    // Column H - URL
          qr_generated: row[8] || 'no',                        // Column I - QR Generated
          is_invited: row[9] || 'no',                          // Column J - Is Invited
          message: row[10] || '',                              // Column K - Message
          generated: row[8] === 'yes'                          // Convert to boolean for dashboard
        }))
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

    // ===== GET ALL MESSAGES =====
    if (type === 'get_all_messages') {
      const data = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
      
      const messages = data
        .filter(row => row[6] && row[6].toString().trim() !== '')
        .map(row => ({
          gid: row[0] || '',
          title: row[1] || '',
          name: row[2] || '',
          rsvp: row[4] || '',
          pax: row[5] || '0',
          note: row[6] || '',
          timestamp: row[3] || null,
          url: row[7] || '',
          qr_generated: row[8] || '',
          is_invited: row[9] || '',
          message: row[10] || ''
        }))
        .filter(message => message.note && message.note.toString().trim() !== '')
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
      const defaultMessage = getDefaultMessage();
      return json({ 
        success: true, 
        defaultMessage: defaultMessage
      }, callback);
    }

    // ===== GET GUEST BY GID =====
    if (!gid) {
      return json({ success: false, error: 'Missing gid parameter' }, callback);
    }
    
    const gidValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
    const rowIndex = gidValues.indexOf(gid) + 2;

    if (rowIndex < 2) {
      return json({ success: false, error: 'INVALID_GUEST' }, callback);
    }

    if (type === 'get') {
      const values = sheet.getRange(rowIndex, 2, 1, 10).getValues()[0];
      return json({ 
        success: true, 
        guest: { 
          title: values[0] || '',
          name: values[1] || '',
          opened_at: values[2] || null,
          rsvp: values[3] || '',
          pax: Number(values[4] || 0),
          note: values[5] || '',
          url: values[6] || '',
          qr_generated: values[7] || 'no',
          is_invited: values[8] || 'no',
          message: values[9] || ''
        } 
      }, callback);
    }

    if (type === 'check_rsvp') {
      const rsvpData = sheet.getRange(rowIndex, 5, 1, 3).getValues()[0];
      if (rsvpData[0]) {
        return json({ 
          success: true, 
          rsvp: { 
            attendance: rsvpData[0], 
            pax: rsvpData[1] || '0', 
            note: rsvpData[2] || '' 
          } 
        }, callback);
      } else {
        return json({ success: true, rsvp: null }, callback);
      }
    }

    if (type === 'rsvp_detail') {
      const values = sheet.getRange(rowIndex, 2, 1, 6).getValues()[0];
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

    return json({ 
      success: false, 
      error: 'Unknown type: ' + type 
    }, callback);
    
  } catch (error) {
    Logger.log('doGet error: ' + error.message);
    Logger.log('Stack: ' + error.stack);
    const callback = e && e.parameter ? e.parameter.callback : null;
    return json({ 
      success: false, 
      error: error.message 
    }, callback);
  }
}

// ===== Handle POST requests =====
function doPost(e) {
  try {
    if (!e || !e.postData) {
      return json({ success: false, error: 'No data received' });
    }

    const SPREADSHEET_ID = '19GQ13gmuVoamT-EH3DQSeaBnr1AV67C8yXNfT38D6Ck';
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheets()[0];
    
    if (!sheet) return json({ success: false, error: 'Sheet not found' });

    const data = JSON.parse(e.postData.contents);
    
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return json({ success: false, error: 'No data in sheet' });
    }

    const gidValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
    const rowIndex = gidValues.indexOf(data.gid) + 2;

    if (rowIndex < 2 && data.type !== 'add_guest' && data.type !== 'update_default_message' && data.type !== 'batch_update_message') {
      return json({ success: false, error: 'INVALID_GUEST' });
    }

    // ===== TRACK OPEN =====
    if (data.type === 'open') {
      sheet.getRange(rowIndex, 4).setValue(new Date());
    }

    // ===== RSVP UPDATE =====
    if (data.type === 'rsvp') {
      sheet.getRange(rowIndex, 5, 1, 3).setValues([[data.rsvp, data.pax, data.note]]);
    }

    // ===== UPDATE QR GENERATED STATUS =====
    if (data.type === 'update_generated') {
      sheet.getRange(rowIndex, 9).setValue(data.generated ? 'yes' : 'no');
    }

    // ===== UPDATE IS_INVITED STATUS =====
    if (data.type === 'update_invited') {
      sheet.getRange(rowIndex, 10).setValue(data.is_invited ? 'yes' : 'no');
    }

    // ===== UPDATE MESSAGE =====
    if (data.type === 'update_message') {
      sheet.getRange(rowIndex, 11).setValue(data.message);
    }

    // ===== UPDATE GUEST INFO =====
    if (data.type === 'update_guest') {
      if (data.title) sheet.getRange(rowIndex, 2).setValue(data.title);
      if (data.name) sheet.getRange(rowIndex, 3).setValue(data.name);
      if (data.url) sheet.getRange(rowIndex, 8).setValue(data.url);
    }

    // ===== BATCH UPDATE - Copy default message to all guests =====
    if (data.type === 'batch_update_message') {
      const defaultMessage = data.message || getDefaultMessage();
      const guestIds = data.guests || [];
      
      if (guestIds.length === 0) {
        // Update all guests
        const allGids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
        let updated = 0;
        for (let i = 0; i < allGids.length; i++) {
          const row = i + 2;
          const currentMessage = sheet.getRange(row, 11).getValue();
          if (!currentMessage || data.force) {
            const guestTitle = sheet.getRange(row, 2).getValue() || '';
            const guestName = sheet.getRange(row, 3).getValue() || '';
            const personalizedMessage = defaultMessage
              .replace(/{title}/g, guestTitle)
              .replace(/{name}/g, guestName)
              .replace(/{gid}/g, allGids[i]);
            sheet.getRange(row, 11).setValue(personalizedMessage);
            updated++;
          }
        }
        return json({ success: true, message: updated + ' guests updated with default message' });
      } else {
        let updated = 0;
        for (const gid of guestIds) {
          const idx = gidValues.indexOf(gid) + 2;
          if (idx >= 2) {
            const guestTitle = sheet.getRange(idx, 2).getValue() || '';
            const guestName = sheet.getRange(idx, 3).getValue() || '';
            const personalizedMessage = defaultMessage
              .replace(/{title}/g, guestTitle)
              .replace(/{name}/g, guestName)
              .replace(/{gid}/g, gid);
            sheet.getRange(idx, 11).setValue(personalizedMessage);
            updated++;
          }
        }
        return json({ success: true, message: updated + ' guests updated with default message' });
      }
    }

    // ===== COPY MESSAGE TO SELECTED GUESTS =====
    if (data.type === 'copy_message_to_guests') {
      const defaultMessage = data.message || getDefaultMessage();
      const guestIds = data.guests || [];
      
      let updated = 0;
      for (const gid of guestIds) {
        const idx = gidValues.indexOf(gid) + 2;
        if (idx >= 2) {
          const guestTitle = sheet.getRange(idx, 2).getValue() || '';
          const guestName = sheet.getRange(idx, 3).getValue() || '';
          const personalizedMessage = defaultMessage
            .replace(/{title}/g, guestTitle)
            .replace(/{name}/g, guestName)
            .replace(/{gid}/g, gid);
          sheet.getRange(idx, 11).setValue(personalizedMessage);
          updated++;
        }
      }
      return json({ success: true, message: updated + ' guests updated with default message' });
    }

    // ===== UPDATE DEFAULT MESSAGE =====
    if (data.type === 'update_default_message') {
      const props = PropertiesService.getScriptProperties();
      props.setProperty('DEFAULT_MESSAGE', data.message);
      return json({ success: true, message: 'Default message updated' });
    }

    // ===== ADD NEW GUEST =====
    if (data.type === 'add_guest') {
      const newGid = data.gid || 'G' + Date.now();
      const newRow = [
        newGid,
        data.title || '',
        data.name || '',
        null,
        null,
        0,
        null,
        data.url || 'https://engagement.loemheng.com/?gid=' + newGid,
        'no',
        data.is_invited || 'yes',
        data.message || ''
      ];
      sheet.appendRow(newRow);
      return json({ success: true, message: 'Guest added', gid: newGid });
    }

    // ===== DELETE GUEST =====
    if (data.type === 'delete_guest') {
      if (rowIndex >= 2) {
        sheet.deleteRow(rowIndex);
        return json({ success: true, message: 'Guest deleted' });
      }
      return json({ success: false, error: 'Guest not found' });
    }

    return json({ success: true });

  } catch (error) {
    Logger.log('doPost error: ' + error.message);
    Logger.log('Stack: ' + error.stack);
    return json({ success: false, error: error.message });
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

// ===== Test function =====
function testAPI() {
  const result = doGet({
    parameter: {
      type: 'get_all_guest',
      callback: 'test'
    }
  });
  Logger.log('Test result: ' + result.getContent());
}
