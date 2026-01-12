const guest = {
    name: "លោក សុខ ដារារដ្ឋ",
    url: "https://engagement.loemheng.com/?gid=eg1a2b1"
};

// Set guest name
document.getElementById("guestName").innerText = guest.name;

// Generate QR
new QRCode(document.getElementById("qr"), {
    text: guest.url,
    width: 160,
    height: 160,
    correctLevel: QRCode.CorrectLevel.H
});

// Download as image
function downloadImage() {
    html2canvas(document.getElementById("capture"), {
        scale: 2,
        useCORS: true
    }).then(canvas => {
        const link = document.createElement("a");
        link.download = `${guest.name.replace(/\s+/g, "_")}_QR.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
    });
}
