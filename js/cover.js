document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('openInvitationLetter');
    const skipBtn = document.getElementById('skipButton');
    const bgMusic = document.getElementById('bgMusic');

    const bgVdo = document.getElementById('bg-video');
    const inVit = document.getElementById('invitation-section');
    const introSection = document.getElementById('intro-section');
    const introVideo = introSection.querySelector('video');

    const INTRO_DURATION = 20000; // ✅ 20 seconds
    let safetyTimer;

    function startIntro() {
        // Hide invitation & background video
        bgVdo.hidden = true;
        inVit.hidden = true;

        // Show intro & skip
        introSection.hidden = false;
        skipBtn.hidden = false;

        // Play music
        bgMusic.volume = 0.6;
        bgMusic.play().catch(() => {});

        // Play intro video
        introVideo.currentTime = 0;
        introVideo.play().catch(() => {});

        // End by video OR timer
        introVideo.onended = goNext;
        safetyTimer = setTimeout(goNext, INTRO_DURATION);
    }

    function goNext() {
        clearTimeout(safetyTimer);
        introVideo.pause();
        window.location.href = 'index.html';
    }

    openBtn.addEventListener('click', startIntro);
    skipBtn.addEventListener('click', goNext);
});
