# HIT HARD FITNESS: website + Excel enquiry system

## Final folder layout (inside your HHD2 folder)

```
HHD2/
├── public/
│   ├── index.html        <- your website page (rename inex.html to index.html)
│   ├── style.css
│   └── script.js
├── admin/
│   ├── index.html        <- admin dashboard page
│   ├── admin.css
│   └── admin.js
├── data/                 <- created automatically on first run (holds the Excel file)
├── node_modules/         <- already created by npm install
├── server.js
├── excelStore.js
├── helpers.js
├── package.json
├── package-lock.json
├── .env                  <- you create this from .env.example
└── .env.example
```

## Run it
1. Open the HHD2 folder in VS Code, then the Terminal (Ctrl + `)
2. `npm install`
3. Copy `.env.example`, rename the copy to `.env`, and set a strong `ADMIN_PASSWORD`
4. `npm start`
5. Website: http://localhost:3000   Admin: http://localhost:3000/admin

## Good to know
- Always open the website at http://localhost:3000 (not Live Server, not by double-clicking).
- Never delete the `data/` folder. It holds every customer record.
- If the Excel file is open in Excel on Windows, new enquiries wait safely in
  `data/pending_leads.jsonl` and are added automatically once the file is closed.
- To receive enquiries from the internet, host this app on a server that runs Node.js (with HTTPS).
