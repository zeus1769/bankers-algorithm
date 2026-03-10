// utility to log messages
function log(message) {
    const area = document.getElementById('logArea');
    area.textContent += message + '\n';
    area.scrollTop = area.scrollHeight;
}

function clearLog() {
    document.getElementById('logArea').textContent = '';
}

// dynamic table helpers
function createMatrixTable(rows, cols, holderId, editable = true) {
    const holder = document.getElementById(holderId);
    holder.innerHTML = '';
    const table = document.createElement('table');
    for (let i = 0; i < rows; i++) {
        const tr = document.createElement('tr');
        for (let j = 0; j < cols; j++) {
            const td = document.createElement('td');
            if (editable) {
                const inp = document.createElement('input');
                inp.type = 'number';
                inp.min = '0';
                inp.value = '0';
                inp.addEventListener('change', computeNeed);
                td.appendChild(inp);
            } else {
                td.textContent = '0';
            }
            tr.appendChild(td);
        }
        table.appendChild(tr);
    }
    holder.appendChild(table);
}

function getMatrix(holderId) {
    const table = document.getElementById(holderId).querySelector('table');
    const rows = [];
    if (!table) return rows;
    for (const tr of table.rows) {
        const row = [];
        for (const cell of tr.cells) {
            const inp = cell.querySelector('input');
            row.push(inp ? parseInt(inp.value) || 0 : parseInt(cell.textContent) || 0);
        }
        rows.push(row);
    }
    return rows;
}

function setMatrix(holderId, matrix) {
    const table = document.getElementById(holderId).querySelector('table');
    if (!table) return;
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
            const cell = table.rows[i].cells[j];
            const inp = cell.querySelector('input');
            if (inp) inp.value = matrix[i][j];
            else cell.textContent = matrix[i][j];
        }
    }
}

function computeNeed() {
    const alloc = getMatrix('allocationTableHolder');
    const max = getMatrix('maxTableHolder');
    const need = [];
    for (let i = 0; i < alloc.length; i++) {
        need[i] = [];
        for (let j = 0; j < alloc[i].length; j++) {
            need[i][j] = Math.max((max[i][j] || 0) - (alloc[i][j] || 0), 0);
        }
    }
    updateMatrixDisplay('needTableHolder', need);
    updateAvailableDisplay();
}

function updateMatrixDisplay(holderId, matrix) {
    const holder = document.getElementById(holderId);
    const table = holder.querySelector('table');
    if (!table) return;
    for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
            table.rows[i].cells[j].textContent = matrix[i][j];
        }
    }
}

function updateAvailableDisplay() {
    // simply keep current values from inputs if editable
}

function initState() {
    clearLog();
    const p = parseInt(document.getElementById('processCount').value) || 1;
    const r = parseInt(document.getElementById('resourceCount').value) || 1;
    createMatrixTable(p, r, 'allocationTableHolder');
    createMatrixTable(p, r, 'maxTableHolder');
    createMatrixTable(p, r, 'needTableHolder', false);
    createMatrixTable(1, r, 'availableTableHolder');
    updateRequestForm(p, r);
    computeNeed();
}

function loadSampleData() {
    clearLog();
    const sample = {
        alloc: [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]],
        max: [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]],
        avail: [3, 3, 2],
    };
    document.getElementById('processCount').value = sample.alloc.length;
    document.getElementById('resourceCount').value = sample.avail.length;
    initState();
    setMatrix('allocationTableHolder', sample.alloc);
    setMatrix('maxTableHolder', sample.max);
    const availTable = document.querySelector('#availableTableHolder table');
    for (let j = 0; j < sample.avail.length; j++) {
        availTable.rows[0].cells[j].querySelector('input').value = sample.avail[j];
    }
    computeNeed();
}

function runSafety() {
    clearLog();
    const alloc = getMatrix('allocationTableHolder');
    const need = getMatrix('needTableHolder');
    const avail = getMatrix('availableTableHolder')[0] || [];
    const p = alloc.length;
    const r = avail.length;
    log(`Starting safety check (P=${p}, R=${r})`);
    const work = avail.slice();
    const finish = Array(p).fill(false);
    const safeSeq = [];
    let changed = true;
    while (changed) {
        changed = false;
        for (let i = 0; i < p; i++) {
            if (!finish[i]) {
                let canRun = true;
                for (let j = 0; j < r; j++) {
                    if (need[i][j] > work[j]) {
                        canRun = false;
                        break;
                    }
                }
                if (canRun) {
                    log(`Process P${i} can finish; adding its allocation back to work.`);
                    for (let j = 0; j < r; j++) work[j] += alloc[i][j];
                    finish[i] = true;
                    safeSeq.push(`P${i}`);
                    changed = true;
                }
            }
        }
    }
    if (finish.every(v => v)) {
        log('System is in a SAFE state. Safe sequence: ' + safeSeq.join(' → '));
        alert('SAFE state\nSequence: ' + safeSeq.join(' → '));
    } else {
        log('System is in an UNSAFE state. No safe sequence found.');
        alert('UNSAFE state');
    }
}

function updateRequestForm(p, r) {
    const select = document.getElementById('targetProcess');
    select.innerHTML = '';
    for (let i = 0; i < p; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = `P${i}`;
        select.appendChild(opt);
    }
    const inputs = document.getElementById('requestInputs');
    inputs.innerHTML = '';
    for (let j = 0; j < r; j++) {
        const label = document.createElement('label');
        label.textContent = `R${j}`;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '0';
        inp.value = '0';
        inp.dataset.resIndex = j;
        inputs.appendChild(label);
        inputs.appendChild(inp);
    }
}

function handleRequest() {
    clearLog();
    const p = getMatrix('allocationTableHolder').length;
    const r = getMatrix('availableTableHolder')[0].length;
    const target = parseInt(document.getElementById('targetProcess').value);
    const request = [];
    document.querySelectorAll('#requestInputs input').forEach(inp => {
        request.push(parseInt(inp.value) || 0);
    });
    const alloc = getMatrix('allocationTableHolder');
    const max = getMatrix('maxTableHolder');
    const need = getMatrix('needTableHolder');
    const avail = getMatrix('availableTableHolder')[0].slice();
    log(`Process P${target} requests [${request.join(', ')}]`);
    // check against need
    for (let j = 0; j < r; j++) {
        if (request[j] > need[target][j]) {
            log(`Request exceeds its maximum need.`);
            alert('Request exceeds maximum need');
            return;
        }
        if (request[j] > avail[j]) {
            log(`Not enough available resources to grant request.`);
            alert('Insufficient available resources');
            return;
        }
    }
    // pretend allocate
    for (let j = 0; j < r; j++) {
        avail[j] -= request[j];
        alloc[target][j] += request[j];
        need[target][j] -= request[j];
    }
    // run safety on pretend state
    const safe = checkSafety(alloc, need, avail);
    if (safe.safe) {
        log('Request can be granted; system remains safe.');
        setMatrix('allocationTableHolder', alloc);
        setMatrix('maxTableHolder', max);
        // update available inputs
        const availTable = document.querySelector('#availableTableHolder table');
        for (let j = 0; j < r; j++) {
            availTable.rows[0].cells[j].querySelector('input').value = avail[j];
        }
        computeNeed();
    } else {
        log('Request denied; system would become unsafe.');
        alert('Request denied (unsafe)');
        // no state change
    }
}

function checkSafety(alloc, need, avail) {
    const p = alloc.length;
    const r = avail.length;
    const work = avail.slice();
    const finish = Array(p).fill(false);
    const safeSeq = [];
    let changed = true;
    while (changed) {
        changed = false;
        for (let i = 0; i < p; i++) {
            if (!finish[i]) {
                let canRun = true;
                for (let j = 0; j < r; j++) {
                    if (need[i][j] > work[j]) {
                        canRun = false;
                        break;
                    }
                }
                if (canRun) {
                    for (let j = 0; j < r; j++) work[j] += alloc[i][j];
                    finish[i] = true;
                    safeSeq.push(i);
                    changed = true;
                }
            }
        }
    }
    return { safe: finish.every(v => v), sequence: safeSeq };
}

// event wiring
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById('initBtn').addEventListener('click', initState);
    document.getElementById('sampleBtn').addEventListener('click', loadSampleData);
    document.getElementById('runSafetyBtn').addEventListener('click', runSafety);
    document.getElementById('requestBtn').addEventListener('click', handleRequest);
    initState();
});