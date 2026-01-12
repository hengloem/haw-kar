async function waitForFonts() {
    if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
    }
}

const guest = {
    name: "លោក សុខ ដារារដ្ឋ",
    url: "https://engagement.loemheng.com/?gid=eg1a2b1"
};

// Set guest name
function loadGuest(guest) {
    document.getElementById("guestName").innerText = guest.name;

    const qrEl = document.getElementById("qr");
    qrEl.innerHTML = "";

    new QRCode(qrEl, {
        text: guest.url,
        width: 130,
        height: 130,
        correctLevel: QRCode.CorrectLevel.H
    });
}

// Generate QR
new QRCode(document.getElementById("qr"), {
    text: guest.url,
    width: 160,
    height: 160,
    correctLevel: QRCode.CorrectLevel.H
});

// Download as image
async function downloadAll() {
    const zip = new JSZip();
    const folder = zip.folder("Engagement_QR");

    // 🔒 Ensure fonts are loaded
    await waitForFonts();

    for (let i = 0; i < guests.length; i++) {
        const guest = guests[i];

        loadGuest(guest);

        // 🕒 wait for DOM + QR render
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
    return new Promise(res => setTimeout(res, ms));
}
