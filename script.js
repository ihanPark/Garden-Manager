/*
 * GARDEN TASK MANAGER — JAVASCRIPT INDEX
 * JS-01  Application state and settings
 * JS-02  DOM, date, ID and status helpers
 * JS-03  Browser storage and save transactions
 * JS-04  Data lookup helpers
 * JS-05  Dashboard, area navigation and task rendering
 * JS-06  Forms, area and task management
 * JS-07  Dialog and interface event handlers
 * JS-08  Photo conversion and attachment
 * JS-09  Backup export, validation and import
 * JS-10  Initialization and startup
 */

'use strict';

// ===== [JS-01] Application state and settings =====

const $ = id => document.getElementById(id), KEY = 'garden-log-v1';
let data = { version: 1, areas: [] }, selected = null, filter = 'all', db = null, mode = 'none', busy = false, editAction = null, photoTarget = null;

// ===== [JS-02] DOM, date, ID and status helpers =====

const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls)
        n.className = cls;
    if (text !== undefined)
        n.textContent = text;
    return n;
}

function btn(text, cls, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
}

function notice(text) {
    $('notice').textContent = text;
    $('notice').hidden = !text;
}

function setStatus(text) {
    $('saveState').textContent = text;
}


// ===== [JS-03] Browser storage and save transactions =====

function openDB() {
    return new Promise((resolve, reject) => {
        try {
            const r = indexedDB.open(KEY, 1);
            r.onupgradeneeded = () => r.result.createObjectStore('state');
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
            r.onblocked = () => reject(new Error('blocked'));
        }
        catch (e) {
            reject(e);
        }
    });
}

function readDB() {
    return new Promise((resolve, reject) => {
        const r = db.transaction('state').objectStore('state').get('main');
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
    });
}

function writeDB(value) {
    return new Promise((resolve, reject) => {
        const t = db.transaction('state', 'readwrite');
        t.objectStore('state').put(value, 'main');
        t.oncomplete = () => resolve();
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error || new Error('abort'));
    });
}

async function persist(value) {
    if (mode === 'idb')
        await writeDB(value);
    else if (mode === 'local')
        localStorage.setItem(KEY, JSON.stringify(value));
    else
        throw new Error('Storage unavailable');
}

async function commit(change) {
    if (busy)
        return false;
    busy = true;
    try {
        const next = JSON.parse(JSON.stringify(data));
        change(next);
        await persist(next);
        data = next;
        setStatus('Autosaved · ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        if (mode === 'idb')
            notice('');
        return true;
    }
    catch (e) {
        notice('Unable to save. Check available storage and browser settings. Existing records have been preserved.');
        return false;
    }
    finally {
        busy = false;
        render();
    }
}


// ===== [JS-04] Data lookup helpers =====

const areaBy = (d, id) => d.areas.find(a => a.id === id);
const taskBy = (d, aid, tid) => areaBy(d, aid)?.tasks.find(t => t.id === tid);

// ===== [JS-05] Dashboard, area navigation and task rendering =====

function render() {
    const all = data.areas.flatMap(a => a.tasks);
    $('areaCount').textContent = data.areas.length;
    $('taskCount').textContent = all.length;
    $('openCount').textContent = all.filter(t => !t.completed).length;
    $('doneCount').textContent = all.filter(t => t.completed).length;
    if (!areaBy(data, selected))
        selected = data.areas[0]?.id || null;
    const nav = $('areas');
    nav.replaceChildren();
    for (const a of data.areas) {
        const b = btn('', 'area', () => {
            selected = a.id;
            filter = 'all';
            render();
        });
        b.setAttribute('aria-pressed', String(a.id === selected));
        b.append(el('span', '', a.name), el('span', 'count', `${a.tasks.filter(t => t.completed).length}/${a.tasks.length}`));
        nav.append(b);
    }
    if (!data.areas.length)
        nav.append(el('div', 'muted', 'No areas yet.'));
    const c = $('content');
    c.replaceChildren();
    const a = areaBy(data, selected);
    if (!a) {
        const e = el('div', 'empty');
        e.append(el('strong', '', 'Create your first garden area'), el('div', '', 'Examples: Front Yard, Vegetable Garden, Flower Bed, Backyard'), btn('+ Add Area', 'primary', () => areaForm()));
        c.append(e);
        return;
    }
    const head = el('div', 'sectionhead'), label = el('div');
    label.append(el('h2', '', a.name), el('div', 'muted', `Tasks: ${a.tasks.length} · Completed: ${a.tasks.filter(t => t.completed).length}`));
    const acts = el('div', 'actions');
    acts.append(btn('Rename', 'small', () => areaForm(a)), btn('Delete Area', 'small danger', () => removeArea(a)), btn('+ Add Task', 'primary', () => taskForm(a.id)));
    head.append(label, acts);
    c.append(head);
    const toolbar = el('div', 'toolbar'), filters = el('div', 'filters');
    for (const [key, label] of [['all', 'All'], ['open', 'Incomplete'], ['done', 'Completed']]) {
        const b = btn(label, '', () => {
            filter = key;
            render();
        });
        b.setAttribute('aria-pressed', String(filter === key));
        filters.append(b);
    }
    const tasks = a.tasks.filter(t => filter === 'all' || (filter === 'done' ? !!t.completed : !t.completed));
    toolbar.append(filters, el('span', 'muted', `${tasks.length} shown`));
    c.append(toolbar);
    const list = el('div', 'tasks');
    for (const t of tasks)
        list.append(taskCard(a, t));
    if (!tasks.length) {
        const e = el('div', 'empty');
        e.append(el('strong', '', a.tasks.length ? 'No tasks match this status.' : 'No tasks yet.'), el('div', '', a.tasks.length ? 'Try selecting a different status.' : 'Add tasks such as weeding, watering, or pruning.'));
        if (!a.tasks.length)
            e.append(btn('+ Add Task', 'primary', () => taskForm(a.id)));
        list.append(e);
    }
    c.append(list);
}

function taskCard(a, t) {
    const card = el('article', 'task'), head = el('div', 'taskhead'), title = el('div');
    title.append(el('span', 'status' + (t.completed ? ' done' : ''), t.completed ? 'Completed' : 'Incomplete'), el('h3', '', t.name));
    const actions = el('div', 'actions');
    actions.append(btn('Edit', 'small', () => taskForm(a.id, t)), btn('Delete', 'small danger', () => removeTask(a.id, t)));
    head.append(title, actions);
    card.append(head);
    if (t.note)
        card.append(el('div', 'note', t.note));
    card.append(el('div', 'taskmeta', t.completed ? 'Completed on: ' + t.completed : 'Not yet completed'));
    if (t.photos.length) {
        const photos = el('div', 'photos');
        t.photos.forEach((p, i) => {
            const item = el('div', 'photo'), b = btn('', 'preview', () => {
                $('bigPhoto').src = p.src;
                $('photoDialog').showModal();
            });
            b.setAttribute('aria-label', `Enlarge photo ${i + 1}`);
            const img = el('img');
            img.src = p.src;
            img.alt = `Task photo ${i + 1}`;
            img.loading = 'lazy';
            b.append(img);
            const del = btn('×', 'remove', () => {
                if (confirm('Delete this photo?'))
                    commit(d => {
                        const q = taskBy(d, a.id, t.id);
                        q.photos = q.photos.filter(x => x.id !== p.id);
                    });
            });
            del.setAttribute('aria-label', `Delete photo ${i + 1}`);
            item.append(b, del);
            photos.append(item);
        });
        card.append(photos);
    }
    const foot = el('div', 'taskfoot');
    if (t.completed) {
        foot.append(btn('Mark Incomplete', '', () => {
            if (confirm('Clear the completion date and mark this task incomplete?'))
                commit(d => {
                    taskBy(d, a.id, t.id).completed = null;
                });
        }), btn('Edit Completion Date', 'small', () => dateForm(a.id, t)));
    }
    else
        foot.append(btn('Mark Complete', 'primary', () => dateForm(a.id, t)));
    foot.append(btn('+ Add Photos', '', () => {
        photoTarget = { aid: a.id, tid: t.id };
        $('photoFile').value = '';
        $('photoFile').click();
    }), el('span', 'muted', `Photos: ${t.photos.length}`));
    card.append(foot);
    return card;
}


// ===== [JS-06] Forms, area and task management =====

function field(label, id, type, value = '', placeholder = '', required = false) {
    const l = el('label', 'field', label);
    const input = el(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea')
        input.type = type;
    input.id = id;
    input.value = value;
    input.placeholder = placeholder;
    input.required = required;
    if (type === 'text')
        input.maxLength = 120;
    if (type === 'textarea')
        input.maxLength = 4000;
    if (type === 'date')
        input.max = today();
    l.append(input);
    return l;
}

function modal(title, fields, action) {
    if (busy)
        return;
    $('dialogTitle').textContent = title;
    $('fields').replaceChildren(...fields);
    editAction = action;
    $('editDialog').showModal();
    $('fields').querySelector('input,textarea')?.focus();
}

function areaForm(a) {
    modal(a ? 'Rename Area' : 'Add Area', [field('Area Name', 'areaName', 'text', a?.name || '', 'e.g., Front Yard', true)], async () => {
        const name = $('areaName').value.trim();
        if (!name) {
            $('areaName').setCustomValidity('Enter an area name.');
            $('areaName').reportValidity();
            $('areaName').oninput = () => $('areaName').setCustomValidity('');
            return false;
        }
        const id = a?.id || uid();
        const ok = await commit(d => {
            if (a)
                areaBy(d, id).name = name;
            else
                d.areas.push({ id, name, tasks: [] });
        });
        if (ok) {
            selected = id;
            filter = 'all';
            render();
        }
        return ok;
    });
}

function taskForm(aid, t) {
    modal(t ? 'Edit Task' : 'Add Task', [field('Task Name', 'taskName', 'text', t?.name || '', 'e.g., Weeding', true), field('Notes (optional)', 'taskNote', 'textarea', t?.note || '', 'Instructions or additional notes')], async () => {
        const name = $('taskName').value.trim(), note = $('taskNote').value.trim();
        if (!name) {
            $('taskName').setCustomValidity('Enter a task name.');
            $('taskName').reportValidity();
            $('taskName').oninput = () => $('taskName').setCustomValidity('');
            return false;
        }
        const ok = await commit(d => {
            if (t) {
                const q = taskBy(d, aid, t.id);
                q.name = name;
                q.note = note;
            }
            else
                areaBy(d, aid).tasks.push({ id: uid(), name, note, completed: null, photos: [] });
        });
        if (ok && !t) {
            filter = 'all';
            render();
        }
        return ok;
    });
}

function dateForm(aid, t) {
    modal(t.completed ? 'Edit Completion Date' : 'Mark Task Complete', [field('Completion Date', 'finishDate', 'date', t.completed || today(), '', true)], () => commit(d => {
        taskBy(d, aid, t.id).completed = $('finishDate').value;
    }));
}

function removeArea(a) {
    if (confirm(`Delete the area “${a.name}” and all its tasks (${a.tasks.length}) and photos?`))
        commit(d => {
            d.areas = d.areas.filter(x => x.id !== a.id);
        });
}

function removeTask(aid, t) {
    if (confirm(`Delete the task “${t.name}” and its attached photos?`))
        commit(d => {
            const a = areaBy(d, aid);
            a.tasks = a.tasks.filter(x => x.id !== t.id);
        });
}


// ===== [JS-07] Dialog and interface event handlers =====

$('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy)
        return;
    const b = e.currentTarget.querySelector('[type=submit]');
    b.disabled = true;
    try {
        if (await editAction())
            $('editDialog').close();
    }
    finally {
        b.disabled = false;
    }
});
$('cancel').onclick = () => {
    if (!busy)
        $('editDialog').close();
};
$('editDialog').addEventListener('cancel', e => {
    if (busy)
        e.preventDefault();
});
$('closePhoto').onclick = () => $('photoDialog').close();
$('photoDialog').addEventListener('close', () => $('bigPhoto').removeAttribute('src'));
$('addArea').onclick = () => areaForm();

// ===== [JS-08] Photo conversion and attachment =====

async function convertPhoto(file) {
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name))
        throw new Error('This is not an image file.');
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = () => rej(new Error('Unsupported image format. Please convert to JPEG or PNG.'));
            img.src = url;
        });
        const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return { id: uid(), src: canvas.toDataURL('image/jpeg', .8) };
    }
    finally {
        URL.revokeObjectURL(url);
    }
}

$('photoFile').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files), target = photoTarget;
    if (!target || !files.length || busy)
        return;
    busy = true;
    setStatus('Processing photos…');
    const photos = [], errors = [];
    try {
        for (const f of files) {
            try {
                photos.push(await convertPhoto(f));
            }
            catch (err) {
                errors.push(f.name + ': ' + err.message);
            }
        }
    }
    finally {
        busy = false;
    }
    let ok = false;
    if (photos.length)
        ok = await commit(d => {
            const t = taskBy(d, target.aid, target.tid);
            if (!t)
                throw new Error('Task not found');
            t.photos.push(...photos);
        });
    else
        setStatus('Existing records preserved');
    if (errors.length)
        notice((ok ? 'Supported photos were saved. ' : '') + 'Unable to attach: ' + errors.join(' / '));
    e.target.value = '';
});

// ===== [JS-09] Backup export, validation and import =====

$('export').onclick = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = el('a');
    a.href = url;
    a.download = 'garden_tasks_backup_' + today() + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
};
function validate(d) {
    if (!d || d.version !== 1 || !Array.isArray(d.areas))
        throw new Error('Invalid garden task backup.');
    const ids = new Set(), id = x => {
        if (typeof x !== 'string' || !x || ids.has(x))
            throw new Error('Duplicate or invalid ID');
        ids.add(x);
        return x;
    };
    const str = x => {
        if (typeof x !== 'string')
            throw new Error('Invalid text');
        return x;
    };
    const date = x => {
        if (x === null)
            return null;
        if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x) || Number.isNaN(Date.parse(x)) || new Date(x).toISOString().slice(0, 10) !== x)
            throw new Error('Invalid completion date');
        return x;
    };
    return { version: 1, areas: d.areas.map(a => ({ id: id(a.id), name: str(a.name), tasks: a.tasks.map(t => ({ id: id(t.id), name: str(t.name), note: str(t.note), completed: date(t.completed), photos: t.photos.map(p => {
                    if (typeof p.src !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.src))
                        throw new Error('Invalid photo');
                    return { id: id(p.id), src: p.src };
                }) })) })) };
}

$('import').onclick = () => {
    if (!busy) {
        $('importFile').value = '';
        $('importFile').click();
    }
};
$('importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f || busy)
        return;
    try {
        const incoming = validate(JSON.parse(await f.text()));
        if (!confirm('Replace current records with this backup? If you need your current records, cancel and export a backup first.'))
            return;
        if (await commit(d => {
            d.areas = incoming.areas;
        })) {
            selected = null;
            filter = 'all';
            render();
            notice('Backup imported successfully.');
        }
    }
    catch (err) {
        notice('Unable to import backup. ' + err.message);
    }
    finally {
        e.target.value = '';
    }
});

// ===== [JS-10] Initialization and startup =====

async function init() {
    busy = true;
    try {
        try {
            db = await openDB();
            const saved = await readDB();
            if (saved)
                data = validate(saved);
            mode = 'idb';
            await persist(data);
        }
        catch (e) {
            try {
                const raw = localStorage.getItem(KEY);
                if (raw)
                    data = validate(JSON.parse(raw));
                localStorage.setItem(KEY, JSON.stringify(data));
                mode = 'local';
                notice('Primary storage is unavailable. Using limited browser storage instead. Attaching many photos may exceed the storage limit.');
            }
            catch (err) {
                mode = 'none';
                notice('Browser storage is unavailable. Reopen the file in a regular browser window.');
            }
        }
        setStatus(mode === 'none' ? 'Storage unavailable' : 'Autosave ready');
    }
    finally {
        busy = false;
        render();
    }
}

init();
