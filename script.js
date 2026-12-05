let initLive = 2;
let initBlank = 2;
const MAX_SHELLS = 10;

let liveLeft = 0;
let blankLeft = 0;
let shells = [];
let currentIndex = 0;
let history = [];

function changeSetup(type, delta) {
    if (type === 'live') {
        initLive = Math.max(0, Math.min(initLive + delta, MAX_SHELLS - initBlank));
    } else {
        initBlank = Math.max(0, Math.min(initBlank + delta, MAX_SHELLS - initLive));
    }
    updateUI();
}

function startRound() {
    liveLeft = initLive;
    blankLeft = initBlank;
    shells = Array.from(
        { length: liveLeft + blankLeft },
        () => ({ mark: null, fired: false, auto: false })
    );
    currentIndex = 0;
    history = [];
    document.getElementById('setupScreen').style.display = 'none';
    document.getElementById('gameScreen').style.display = 'block';
    updateUI();
}

function resetToSetup() {
    document.getElementById('gameScreen').style.display = 'none';
    document.getElementById('setupScreen').style.display = 'block';
    updateUI();
}

function cycleSlot(index) {
    if (shells[index].fired) return;

    const activeManual = shells.filter(s => !s.fired && !s.auto);
    const manualLive = activeManual.filter(s => s.mark === 'live').length;
    const manualBlank = activeManual.filter(s => s.mark === 'blank').length;
    const currentMark = shells[index].auto ? null : shells[index].mark;

    let nextMark = null;
    if (currentMark === null) {
        if (manualLive < liveLeft) {
            nextMark = 'live';
        } else if (manualBlank < blankLeft) {
            nextMark = 'blank';
        }
    } else if (currentMark === 'live' && manualBlank < blankLeft) {
        nextMark = 'blank';
    } else if (currentMark === 'blank') {
        nextMark = null;
    }

    if (nextMark === currentMark && !shells[index].auto) return;

    saveHistory();

    shells.forEach(s => {
        if (s.auto) {
            s.mark = null;
            s.auto = false;
        }
    });

    shells[index].mark = nextMark;
    shells[index].auto = false;
    updateUI();
}

function shoot(type) {
    if (
        currentIndex >= shells.length ||
        (type === 'live' && liveLeft <= 0) ||
        (type === 'blank' && blankLeft <= 0)
    ) {
        return;
    }

    saveHistory();

    if (type === 'live') {
        liveLeft--;
    } else {
        blankLeft--;
    }

    shells[currentIndex].mark = type;
    shells[currentIndex].fired = true;
    shells[currentIndex].auto = false;
    currentIndex++;
    updateUI();
}

function undo() {
    if (!history.length) return;

    const prev = history.pop();
    liveLeft = prev.liveLeft;
    blankLeft = prev.blankLeft;
    currentIndex = prev.currentIndex;
    shells = prev.shells;
    updateUI();
}

function updateUI() {
    document.getElementById('setupLive').textContent = initLive;
    document.getElementById('setupBlank').textContent = initBlank;
    document.getElementById('startBtn').disabled = (initLive + initBlank === 0);

    document.getElementById('remLive').textContent = liveLeft;
    document.getElementById('remBlank').textContent = blankLeft;

    shells.forEach(s => {
        if (s.auto) {
            s.mark = null;
            s.auto = false;
        }
    });

    const activeBeforeAuto = shells.filter(s => !s.fired);
    const manualLiveCount = activeBeforeAuto.filter(s => s.mark === 'live').length;
    const manualBlankCount = activeBeforeAuto.filter(s => s.mark === 'blank').length;

    if (manualLiveCount >= liveLeft && liveLeft >= 0) {
        shells.forEach(s => {
            if (!s.fired && s.mark === null) {
                s.mark = 'blank';
                s.auto = true;
            }
        });
    } else if (manualBlankCount >= blankLeft && blankLeft >= 0) {
        shells.forEach(s => {
            if (!s.fired && s.mark === null) {
                s.mark = 'live';
                s.auto = true;
            }
        });
    }

    const isOver = currentIndex >= shells.length;
    const curShell = shells[currentIndex];
    const isKnownBlank = curShell && curShell.mark === 'blank';
    const isKnownLive = curShell && curShell.mark === 'live';

    document.getElementById('btnShootLive').disabled = liveLeft <= 0 || isKnownBlank;
    document.getElementById('btnShootBlank').disabled = blankLeft <= 0 || isKnownLive;

    document.getElementById('shootButtons').style.display = isOver ? 'none' : 'grid';
    document.getElementById('emptyScreen').style.display = isOver ? 'block' : 'none';

    if (isOver) {
        document.getElementById('liveChance').textContent = '0%';
        document.getElementById('blankChance').textContent = '0%';
    } else {
        const activeManual = shells.filter(s => !s.fired);
        const manualLive = activeManual.filter(s => s.mark === 'live').length;
        const unkCount = activeManual.filter(s => s.mark === null).length;
        const unkLive = Math.max(0, liveLeft - manualLive);
        const cur = shells[currentIndex];

        let liveProb = 0;
        if (cur.mark === 'live') {
            liveProb = 100;
        } else if (cur.mark === 'blank') {
            liveProb = 0;
        } else if (unkCount > 0) {
            liveProb = Math.round((unkLive / unkCount) * 100);
        }

        document.getElementById('liveChance').textContent = liveProb + '%';
        document.getElementById('blankChance').textContent = (100 - liveProb) + '%';
    }

    const container = document.getElementById('shellsContainer');
    container.innerHTML = '';

    shells.forEach((shell, idx) => {
        const wrap = document.createElement('div');
        wrap.className = 'shell-wrapper';

        const ptr = document.createElement('div');
        ptr.className = 'pointer';
        ptr.textContent = (idx === currentIndex && !isOver) ? '▼' : '';

        const slot = document.createElement('div');
        slot.className = 'slot';
        if (idx === currentIndex && !isOver) slot.classList.add('current');
        if (shell.mark) slot.classList.add(shell.mark);
        if (shell.fired) slot.classList.add('fired');

        const num = document.createElement('div');
        num.className = 'slot-num';
        num.textContent = '#' + (idx + 1);

        const st = document.createElement('div');
        st.className = 'slot-status';
        if (shell.mark === 'live') {
            st.textContent = 'БОЕВОЙ';
        } else if (shell.mark === 'blank') {
            st.textContent = 'ХОЛОСТ';
        } else {
            st.textContent = '?';
        }

        slot.appendChild(num);
        slot.appendChild(st);
        slot.onclick = () => cycleSlot(idx);

        wrap.appendChild(ptr);
        wrap.appendChild(slot);
        container.appendChild(wrap);
    });
}

function saveHistory() {
    history.push({
        liveLeft,
        blankLeft,
        currentIndex,
        shells: shells.map(s => ({ ...s }))
    });
}



(function () {
  'use strict';

  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    return false;
  });

  document.addEventListener('keydown', function (e) {
    const ctrlOrCmd = e.ctrlKey || e.metaKey;
    const shiftOrAlt = e.shiftKey || e.altKey;

    if (e.code === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }

    if (ctrlOrCmd && shiftOrAlt && ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE', 'KeyM'].includes(e.code)) {
      e.preventDefault();
      return false;
    }

    if (ctrlOrCmd && ['KeyU', 'KeyS', 'KeyP', 'KeyA'].includes(e.code)) {
      e.preventDefault();
      return false;
    }

    if (ctrlOrCmd && e.shiftKey && e.code === 'KeyS') {
      e.preventDefault();
      return false;
    }
  });

  document.addEventListener('selectstart', function (e) {
    e.preventDefault();
  });

  document.addEventListener('dragstart', function (e) {
    e.preventDefault();
  });

  ['copy', 'cut'].forEach(function (event) {
    document.addEventListener(event, function (e) {
      e.preventDefault();
    });
  });

  setInterval(function () {
    (function () {
      return false;
    })['constructor']('debugger')();
  }, 1000);

  setInterval(function () {
    console.clear();
  }, 2000);
})();

