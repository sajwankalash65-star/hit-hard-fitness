/* HIT HARD FITNESS - admin dashboard script */
(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const state = { page: 1, limit: 20, search: '', service: '', from: '', to: '' };
  let servicesFilled = false;
  let searchTimer = null;

  const rowsEl = $('#rows');

  /** Safely create an element. All text goes through textContent, so stored data can never run as code. */
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function showError(message) {
    const box = $('#error');
    box.textContent = message || '';
    box.hidden = !message;
  }

  function renderStats(stats) {
    $('#statTotal').textContent = stats.total;
    $('#statToday').textContent = stats.today;
    $('#statWeek').textContent = stats.last7;
    $('#statPending').textContent = stats.pending;
    $('#statPendingCard').hidden = !stats.pending;
  }

  function fillServices(list) {
    if (servicesFilled) return;
    const select = $('#service');
    list.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      select.appendChild(opt);
    });
    servicesFilled = true;
  }

  function renderRows(rows) {
    rowsEl.replaceChildren();
    rows.forEach((r) => {
      const tr = document.createElement('tr');

      const sno = el('td', null, 'center nowrap');
      if (r.pending) sno.appendChild(el('span', 'Pending', 'tag pending'));
      else sno.textContent = r.serial;
      tr.appendChild(sno);

      tr.appendChild(el('td', r.name, 'nowrap'));

      const mobileCell = el('td', null, 'nowrap');
      const tel = el('a', r.mobile);
      tel.href = `tel:+91${encodeURIComponent(r.mobile)}`;
      mobileCell.appendChild(tel);
      tr.appendChild(mobileCell);

      const emailCell = el('td');
      const mail = el('a', r.email);
      mail.href = `mailto:${encodeURIComponent(r.email)}`;
      emailCell.appendChild(mail);
      tr.appendChild(emailCell);

      tr.appendChild(el('td', r.age, 'center'));
      tr.appendChild(el('td', null)).appendChild(el('span', r.service, 'tag'));

      const msgCell = el('td');
      const msg = el('div', r.message || '—', 'msg');
      msg.title = 'Click to expand';
      msg.addEventListener('click', () => msg.classList.toggle('open'));
      msgCell.appendChild(msg);
      tr.appendChild(msgCell);

      tr.appendChild(el('td', r.date, 'nowrap'));
      tr.appendChild(el('td', r.time, 'nowrap'));
      rowsEl.appendChild(tr);
    });
    $('#empty').hidden = rows.length > 0;
  }

  async function load() {
    const params = new URLSearchParams({ page: state.page, limit: state.limit });
    ['search', 'service', 'from', 'to'].forEach((k) => {
      if (state[k]) params.set(k, state[k]);
    });

    try {
      const res = await fetch(`/admin/api/leads?${params}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
      if (res.status === 401) { location.reload(); return; } // login prompt appears again
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.message || 'Could not load enquiries.');

      showError('');
      state.page = data.page;
      fillServices(data.services);
      renderStats(data.stats);
      renderRows(data.rows);

      $('#count').textContent = `${data.total} enquir${data.total === 1 ? 'y' : 'ies'} found`;
      $('#pageInfo').textContent = `Page ${data.page} of ${data.pages}`;
      $('#prevBtn').disabled = data.page <= 1;
      $('#nextBtn').disabled = data.page >= data.pages;
    } catch (err) {
      showError(err.message || 'Something went wrong while loading enquiries.');
    }
  }

  /* ---------- Events ---------- */
  $('#search').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.search = e.target.value.trim(); state.page = 1; load(); }, 300);
  });
  $('#service').addEventListener('change', (e) => { state.service = e.target.value; state.page = 1; load(); });
  $('#from').addEventListener('change', (e) => { state.from = e.target.value; state.page = 1; load(); });
  $('#to').addEventListener('change', (e) => { state.to = e.target.value; state.page = 1; load(); });
  $('#clearBtn').addEventListener('click', () => {
    Object.assign(state, { page: 1, search: '', service: '', from: '', to: '' });
    $('#search').value = ''; $('#service').value = ''; $('#from').value = ''; $('#to').value = '';
    load();
  });
  $('#prevBtn').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; load(); } });
  $('#nextBtn').addEventListener('click', () => { state.page += 1; load(); });
  $('#refreshBtn').addEventListener('click', load);

  // Auto refresh every 30 seconds while the tab is visible
  setInterval(() => { if (!document.hidden) load(); }, 30000);

  load();
})();
