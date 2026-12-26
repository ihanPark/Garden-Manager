# Garden Task Manager — Source Code Guide

This edition reorganizes the existing English program for readability. It does not add features or dependencies, change the data model, or rename existing functions, IDs, or CSS classes.

## 1. File structure

```text
garden_manager/
├── index.html   # Page structure and dialogs
├── style.css    # Appearance and responsive layout
├── script.js    # Application logic and storage
└── README.md    # Source index and maintenance guide
```

## 2. Run the application

Extract all files into the same folder, then open `index.html` in a browser. No installation or build step is needed. Export a backup from the previous version before switching file locations; browser storage access can vary by browser and origin.

## 3. Source index

Use Ctrl+F (Windows/Linux) or Cmd+F (macOS) in your editor to search for a section ID in brackets, such as `[JS-08]`. Line numbers refer to this release and may change after editing.

### `index.html`

| Section | Line | Description |
|---|---:|---|
| `HTML-01` | 14 | Document settings and stylesheet |
| `HTML-02` | 23 | Header and backup controls |
| `HTML-03` | 37 | Notifications and dashboard statistics |
| `HTML-04` | 58 | Garden area navigation and task content |
| `HTML-05` | 70 | Footer and storage information |
| `HTML-06` | 76 | Edit and photo preview dialogs |
| `HTML-07` | 95 | Photo input and application script |

### `style.css`

| Section | Line | Description |
|---|---:|---|
| `CSS-01` | 17 | Theme variables and base styles |
| `CSS-02` | 47 | Buttons and interactive controls |
| `CSS-03` | 96 | Page layout, header and typography |
| `CSS-04` | 151 | Dashboard statistics |
| `CSS-05` | 182 | Main layout and garden area navigation |
| `CSS-06` | 247 | Area heading and task filters |
| `CSS-07` | 289 | Task cards and completion status |
| `CSS-08` | 348 | Photo thumbnails and controls |
| `CSS-09` | 391 | Empty states, footer and notices |
| `CSS-10` | 434 | Dialogs and form fields |
| `CSS-11` | 483 | Photo preview and accessibility |
| `CSS-12` | 511 | Responsive mobile layout |

### `script.js`

| Section | Line | Description |
|---|---:|---|
| `JS-01` | 17 | Application state and settings |
| `JS-02` | 22 | DOM, date, ID and status helpers |
| `JS-03` | 55 | Browser storage and save transactions |
| `JS-04` | 124 | Data lookup helpers |
| `JS-05` | 129 | Dashboard, area navigation and task rendering |
| `JS-06` | 250 | Forms, area and task management |
| `JS-07` | 354 | Dialog and interface event handlers |
| `JS-08` | 382 | Photo conversion and attachment |
| `JS-09` | 445 | Backup export, validation and import |
| `JS-10` | 515 | Initialization and startup |

## 4. Where to edit common features

| Feature | Source location |
|---|---|
| Application title and dashboard labels | `index.html`, HTML-02 / HTML-03 |
| Theme colors | `style.css`, CSS-01 |
| Desktop and mobile layout | `style.css`, CSS-05 / CSS-12 |
| Add, rename or delete an area | `script.js`, JS-06: `areaForm`, `removeArea` |
| Add, edit or delete a task | `script.js`, JS-06: `taskForm`, `removeTask` |
| Completion date | `script.js`, JS-05 / JS-06: `taskCard`, `dateForm` |
| Task filtering and display | `script.js`, JS-05: `render`, `taskCard` |
| Photo preview and deletion | `script.js`, JS-05 / JS-07: `taskCard`, dialog handlers |
| Photo upload and compression | `script.js`, JS-08: `convertPhoto`, file change handler |
| Automatic saving | `script.js`, JS-03: `persist`, `commit` |
| Backup import and export | `script.js`, JS-09: backup handlers, `validate` |
| Startup and storage fallback | `script.js`, JS-10: `init` |

## 5. Application flow

1. `init()` opens browser storage and loads saved records, or attempts the existing localStorage fallback.
2. `render()` updates the dashboard, area navigation, and task list.
3. Forms and event handlers collect user input and call `commit(change)` for data changes.
4. `commit()` copies the current data, applies the change, persists it, and refreshes the UI.
5. Backup controls export or validate and import JSON records.

## 6. Data model (unchanged)

```js
{
    version: 1,
    areas: [
        {
            id: "area-id",
            name: "Front Yard",
            tasks: [
                {
                    id: "task-id",
                    name: "Weeding",
                    note: "",
                    completed: null, // or a YYYY-MM-DD string
                    photos: []       // each photo has an id and src
                }
            ]
        }
    ]
}
```

The browser storage key remains `garden-log-v1`. Existing JSON backups remain in the same format.

## 7. Verification

- JavaScript syntax check passed (Node.js).
- Parsed JavaScript syntax trees match the original, ignoring source positions and literal formatting.
- Parsed CSS rules, declaration values, and their order match the original.
- HTML elements, attributes, and non-whitespace text match the original.
- No full interactive browser test was performed. Formatting adds whitespace and comments to the HTML, so its raw source is not byte-for-byte identical.
