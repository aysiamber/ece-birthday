function celebrate() {
    const container = document.getElementById('confetti-container');
    const colors = ['#ff69b4', '#ffb6c1', '#ffc0cb', '#fff0f5', '#e0b0ff', '#ffdae9'];
    
    for (let i = 0; i < 160; i++) {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');
        
        confetti.style.left = Math.random() * 100 + 'vw';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDuration = (Math.random() * 2 + 2) + 's'; 
        confetti.style.opacity = Math.random();
        
        const size = Math.random() * 9 + 6;
        confetti.style.width = size + 'px';
        confetti.style.height = size + 'px';
        
        container.appendChild(confetti);
        
        setTimeout(() => { confetti.remove(); }, 4000);
    }
}

// Automatically switch to a fun click/tap mechanic to guarantee it works!
function activateMic() {
    // Start microphone listening and detect loud sound to blow the candle
    startMicListening();
}

let audioCtx = null;
let analyser = null;
let dataArray = null;
let mediaStream = null;
let listening = false;

function startMicListening() {
    if (listening) return;
    // keep visible text unchanged to preserve page aesthetics

    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        mediaStream = stream;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);

        const bufferLength = analyser.fftSize;
        dataArray = new Float32Array(bufferLength);
        listening = true;

        const threshold = 0.03; // adjust sensitivity: lower = more sensitive
        let triggered = false;

        function check() {
            if (!listening) return;
            analyser.getFloatTimeDomainData(dataArray);
            // compute RMS
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i] * dataArray[i];
            }
            const rms = Math.sqrt(sum / dataArray.length);

            // Debug: occasionally log RMS when it's in a notable range
            // (comment out if too verbose)
            // if (rms > 0.02) console.log('rms', rms.toFixed(4));

            if (rms > threshold && !triggered) {
                triggered = true;
                blowOut();
            }

            requestAnimationFrame(check);
        }

        check();
    }).catch(err => {
        console.warn('Microphone access denied or not available', err);
        // fallback: let click manually blow (do not change visible text)
        const actionButton = document.getElementById('action-btn');
        actionButton.onclick = () => blowOut();
    });
}

function blowOut() {
    listening = false;
    // stop media tracks
    if (mediaStream) {
        mediaStream.getTracks().forEach(t => t.stop());
        mediaStream = null;
    }
    if (audioCtx) {
        try { audioCtx.close(); } catch (e) {}
        audioCtx = null;
    }

    const flame = document.querySelector('.flame');
    const glow = document.getElementById('interactive-glow');

    // remove glow immediately
    if (glow) glow.classList.add('out');

    // animate flame out then remove it from layout for a clear effect
    if (flame) {
        flame.classList.add('out');
        // ensure it's removed after its CSS transition finishes
        const removeAfter = () => {
            flame.style.display = 'none';
            flame.removeEventListener('transitionend', removeAfter);
        };
        flame.addEventListener('transitionend', removeAfter);
        // fallback: force hide after 750ms in case transitionend doesn't fire
        setTimeout(() => { if (flame && flame.style.display !== 'none') flame.style.display = 'none'; }, 750);
    }

    // show smoke puff for obvious extinguish
    const smoke = document.querySelector('.smoke');
    if (smoke) {
        smoke.classList.remove('puff');
        void smoke.offsetWidth; // reflow to restart animation
        smoke.classList.add('puff');
    }

    // darken the wick to show it was blown
    const wick = document.querySelector('.wick');
    if (wick) wick.classList.add('wick-char');

    celebrate();
}

// Fallback: let user click the flame or press 'b' to blow out if mic fails
document.addEventListener('click', (e) => {
    const f = e.target.closest && e.target.closest('.flame');
    if (f) blowOut();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'b' || e.key === 'B') blowOut();
});
