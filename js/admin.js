let guests = [];

async function waitForFonts() {
    if (document.fonts?.ready) {
        await document.fonts.ready;
    }
}

function getAllGuest() {
    jsonp(APP_SCRIPT_URL, { type: "get_all_guest" }, function (res) {
        if (res.success && Array.isArray(res.messages)) {
            guests = res.messages.filter(g => g.gid && g.name);
            loadGuest(guests[0]);
        }
    });
}

function loadGuest(guest) {
    document.getElementById("guestName").innerText = guest.name;

    const qrEl = document.getElementById("qr");
    qrEl.innerHTML = "";

    new QRCode(qrEl, {
        text: guest.url || `https://engagement.loemheng.com/?gid=${guest.gid}`,
        width: 130,
        height: 130,
        correctLevel: QRCode.CorrectLevel.H
    });
}

async function downloadAll() {
    if (!guests.length) return;

    const zip = new JSZip();
    const folder = zip.folder("Engagement_QR");

    await waitForFonts();

    for (const guest of guests) {
        loadGuest(guest);
        await wait(350);

        const canvas = await html2canvas(
            document.getElementById("capture"),
            {
                scale: 2,
                useCORS: true,
                allowTaint: true,
                backgroundColor: null
            }
        );

        const base64 = canvas.toDataURL("image/png").split(",")[1];

        folder.file(
            `${guest.gid}_${guest.name.replace(/\s+/g, "_")}.png`,
            base64,
            { base64: true }
        );
    }

    const blob = await zip.generateAsync({ type: "blob" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Engagement_QR_All_Guests.zip";
    link.click();
}


function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

document.addEventListener("DOMContentLoaded", async () => {
    await waitForFonts();   // ensure Khmer font is ready
    getAllGuest();          // load data after DOM is ready
});
