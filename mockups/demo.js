/* Altara demo — interaction layer.
   Turns the static mockups into a clickable prototype:
   - lesson multiple-choice with correct/incorrect feedback
   - onboarding option + chip selection
   - HQ tabs, team filters, catalog search
   - floating assistant open/close + mini chat
   - conversational Apply chat
   - real clipboard copy
   Anything still without a real action falls back to a "demo" toast, so nothing
   ever feels broken in front of a customer. Real links navigate as usual. */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ---------- toast ---------- */
  var holder = null;
  function toast(msg) {
    if (!holder) {
      holder = document.createElement('div');
      holder.className = 'demo-toast-holder';
      document.body.appendChild(holder);
    }
    var t = document.createElement('div');
    t.className = 'demo-toast';
    t.textContent = msg;
    holder.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }, 2200);
  }

  function messageFor(el) {
    var text = (el.textContent || '').trim().toLowerCase();
    var icon = '';
    var use = el.querySelector('use');
    if (use) icon = (use.getAttribute('href') || use.getAttribute('xlink:href') || '');
    function t(re) { return re.test(text); }
    if (t(/exportar|csv/)) return 'Exportando CSV… (demo)';
    if (t(/pdf|relatório pdf/) || icon === '#i-download') return 'Gerando relatório PDF… (demo)';
    if (t(/compartilh|linkedin|post/) || icon === '#i-share' || icon === '#i-linkedin') return 'Pronto pra compartilhar no LinkedIn (demo)';
    if (t(/baixar|download/)) return 'Download iniciado (demo)';
    if (t(/lembrete|disparar|enviar|notificar|anúncio|anuncio/) || icon === '#i-send' || icon === '#i-megaphone') return 'Mensagem enviada para o time (demo)';
    if (t(/salvar|favorit/) || icon === '#i-bookmark' || icon === '#i-heart') return 'Salvo ✓ (demo)';
    if (t(/configur/) || icon === '#i-settings') return 'Configurações disponíveis no produto completo';
    if (t(/editar|arquivar|destaque|revisar|manter/) || icon === '#i-edit' || icon === '#i-archive' || icon === '#i-flag') return 'Ação de gestão disponível no produto completo';
    if (t(/refinar|reportar|usar agora|usar no|abrir no/)) return 'Disponível no produto completo';
    if (icon === '#i-help' || icon === '#i-info') return 'Ajuda contextual disponível no produto completo';
    return 'Recurso disponível no produto completo';
  }

  /* ---------- helpers ---------- */
  function selectSingle(el, sel) {
    var group = el.parentElement;
    [].forEach.call(group.querySelectorAll(sel), function (c) { c.classList.remove('selected'); });
    el.classList.add('selected');
  }

  /* ---------- lesson feedback ---------- */
  function revealLessonFeedback(btn) {
    var choices = [].slice.call(document.querySelectorAll('.choice-options .choice'));
    if (!choices.length) return false;
    var selected = document.querySelector('.choice-options .choice.selected') || choices[0];
    var correct = choices[0]; // first option is the intended answer
    var ok = selected === correct;
    if (!document.querySelector('.licao-feedback')) {
      var fb = document.createElement('div');
      fb.className = 'licao-feedback ' + (ok ? 'is-correct' : 'is-wrong');
      fb.innerHTML = ok
        ? '<strong>✓ Isso aí.</strong> Copilot já vive dentro do M365 — acessa Word, Excel e PDFs sem upload manual. Pra esse caso, integração no fluxo de trabalho ganha de "modelo mais potente".'
        : '<strong>Quase.</strong> A escolha mais forte é <strong>Microsoft Copilot</strong>: já integrado ao M365, acessa os arquivos sem upload manual. Aqui a integração no fluxo importa mais que o modelo.';
      var actions = document.querySelector('.licao-actions');
      actions.parentElement.insertBefore(fb, actions);
      correct.classList.add('choice-correct');
      if (!ok) selected.classList.add('choice-wrong');
    }
    btn.dataset.revealed = '1';
    if (btn.firstChild && btn.firstChild.nodeType === 3) btn.firstChild.nodeValue = ' Continuar ';
    return true;
  }

  /* ---------- floating assistant ---------- */
  function ensureFab() {
    var panel = document.querySelector('.fab-panel');
    if (!panel || document.querySelector('.fab')) return;
    var b = document.createElement('button');
    b.className = 'fab hidden';
    b.setAttribute('aria-label', 'Abrir assistente');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
    document.body.appendChild(b);
  }
  function openFab(open) {
    var fab = document.querySelector('.fab');
    var panel = document.querySelector('.fab-panel');
    if (panel) panel.style.display = open ? '' : 'none';
    if (fab) fab.classList.toggle('hidden', open);
  }
  function fabSend() {
    var input = document.querySelector('.fab-input input, .fab-input-wrapper input');
    var body = document.querySelector('.fab-body');
    if (!input || !body) return;
    var v = input.value.trim();
    if (!v) return;
    body.insertAdjacentHTML('beforeend', '<div class="fab-msg user"><div class="fab-avatar">JB</div><div class="fab-bubble">' + esc(v) + '</div></div>');
    input.value = '';
    body.scrollTop = body.scrollHeight;
    setTimeout(function () {
      body.insertAdjacentHTML('beforeend', '<div class="fab-msg"><div class="fab-avatar"></div><div class="fab-bubble">Boa pergunta. No produto completo eu respondo na hora — e se precisar de um plano completo, é só abrir o Apply.</div></div>');
      body.scrollTop = body.scrollHeight;
    }, 600);
  }

  /* ---------- apply chat ---------- */
  function chatSay(text) {
    var any = document.querySelector('.chat-message');
    if (!any) return;
    var c = any.parentElement;
    c.insertAdjacentHTML('beforeend', '<div class="chat-message user"><div class="chat-bubble">' + esc(text) + '</div></div>');
    c.scrollTop = c.scrollHeight;
    setTimeout(function () {
      c.insertAdjacentHTML('beforeend', '<div class="chat-message"><div class="chat-bubble">Perfeito, anotado. Já tenho contexto suficiente pra montar seu plano. Adicione mais detalhes ou gere o Action Plan agora.</div></div>');
      c.scrollTop = c.scrollHeight;
      revealGenerate();
    }, 650);
  }
  function revealGenerate() {
    if (document.querySelector('.chat-generate')) return;
    var area = document.querySelector('.chat-input-area');
    if (!area) return;
    var a = document.createElement('a');
    a.href = 'coach-apply-output.html';
    a.className = 'btn btn-primary chat-generate';
    a.textContent = 'Gerar Action Plan →';
    area.parentElement.insertBefore(a, area);
  }
  function chatSendFromInput() {
    var ta = document.querySelector('.chat-input textarea');
    if (!ta) return;
    var v = ta.value.trim();
    if (!v) { revealGenerate(); return; }
    ta.value = '';
    chatSay(v);
  }

  /* ---------- copy ---------- */
  function doCopy(node) {
    var block = node.closest('.prompt-block, .prompt-card, .prompt-preview-side') || document;
    var src = block.querySelector('.prompt-preview-text, .prompt-text, pre, code, textarea');
    var text = (src ? src.textContent : block.textContent || '').trim();
    function done() { toast('Prompt copiado ✓'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else { fallbackCopy(text, done); }
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); done();
    } catch (e) { toast('Copiado ✓ (demo)'); }
  }

  /* ---------- team filters ---------- */
  function filterVal(prefix) {
    var sels = document.querySelectorAll('.filter-select');
    for (var i = 0; i < sels.length; i++) {
      var s = sels[i];
      if (s.options[0] && s.options[0].text.indexOf(prefix) === 0) {
        var v = s.options[s.selectedIndex].text;
        return v.indexOf(prefix) === 0 ? null : v;
      }
    }
    return null;
  }
  function applyTeamFilters() {
    var dept = filterVal('Departamento');
    var st = filterVal('Status');
    var stRoot = st ? st.replace(/s$/, '') : null; // Ativos -> Ativo
    document.querySelectorAll('.team-table tbody tr').forEach(function (tr) {
      var txt = tr.textContent;
      var ok = (!dept || txt.indexOf(dept) >= 0) && (!stRoot || txt.indexOf(stRoot) >= 0);
      tr.style.display = ok ? '' : 'none';
    });
  }

  /* ---------- catalog search ---------- */
  function filterCards(q) {
    q = (q || '').toLowerCase();
    document.querySelectorAll('.use-card').forEach(function (card) {
      if (card.classList.contains('use-card-create')) { card.style.display = ''; return; }
      card.style.display = card.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
    });
  }
  function filterRecursos(q) {
    q = (q || '').toLowerCase();
    document.querySelectorAll('.grid-3 .card').forEach(function (card) {
      card.style.display = card.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
    });
  }

  /* ---------- personalization ---------- */
  var P_KEY = 'altara-demo-v1';
  function pGet() { try { return JSON.parse(localStorage.getItem(P_KEY) || '{}'); } catch (e) { return {}; } }
  function escAttr(s) { return s ? String(s).replace(/"/g, '&quot;') : ''; }
  function pInitials(name) {
    var w = String(name).trim().split(/\s+/).filter(Boolean);
    var i = ((w[0] || '').charAt(0) + (w[1] || '').charAt(0)).toUpperCase();
    return i || (w[0] || '').slice(0, 2).toUpperCase();
  }
  function setAvatars(oldText, init) {
    document.querySelectorAll('.avatar').forEach(function (a) {
      if (a.textContent.trim() === oldText) a.textContent = init;
    });
  }
  function pWalk(pairs) {
    var skip = { SCRIPT: 1, STYLE: 1, INPUT: 1, TEXTAREA: 1 };
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = n.parentNode;
        if (p && skip[p.nodeName]) return NodeFilter.FILTER_REJECT;
        if (p && p.closest && p.closest('#altara-demo-panel, #altara-demo-gear, .avatar')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var v = node.nodeValue;
      for (var i = 0; i < pairs.length; i++) {
        if (v.indexOf(pairs[i][0]) >= 0) v = v.split(pairs[i][0]).join(pairs[i][1]);
      }
      if (v !== node.nodeValue) node.nodeValue = v;
    });
  }
  function personalize() {
    var cfg = pGet();
    var pairs = [];
    if (cfg.company) {
      pairs.push(['ZNIT Consultoria', cfg.company]);
      pairs.push(['ZNIT', cfg.company.split(/[\s·]/)[0]]);
    }
    if (cfg.employee) {
      pairs.push(['João Bruno Palermo', cfg.employee]);
      pairs.push(['João Bruno', cfg.employee.split(/\s+/).slice(0, 2).join(' ')]);
    }
    if (cfg.leader) {
      pairs.push(['Brittany Moore', cfg.leader]);
      pairs.push(['Brittany', cfg.leader.split(/\s+/)[0]]);
    }
    if (pairs.length) pWalk(pairs);
    if (cfg.employee) {
      setAvatars('JB', pInitials(cfg.employee));
      document.querySelectorAll('input').forEach(function (inp) {
        if (/jo[ãa]o bruno/i.test(inp.value || '')) inp.value = cfg.employee;
      });
    }
    if (cfg.leader) setAvatars('BM', pInitials(cfg.leader));
  }
  function injectDemoBar() {
    if (document.getElementById('altara-demo-gear')) return;
    var cfg = pGet();
    var gear = document.createElement('button');
    gear.id = 'altara-demo-gear';
    gear.type = 'button';
    gear.innerHTML = '⚙ Personalizar';
    var panel = document.createElement('div');
    panel.id = 'altara-demo-panel';
    panel.hidden = true;
    panel.innerHTML =
      '<h4>Personalizar demo</h4>' +
      '<p class="hint">Coloque os dados do cliente — reflete em todas as telas.</p>' +
      '<label>Empresa<input data-k="company" placeholder="ZNIT Consultoria" value="' + escAttr(cfg.company) + '"></label>' +
      '<label>Líder / CEO<input data-k="leader" placeholder="Brittany" value="' + escAttr(cfg.leader) + '"></label>' +
      '<label>Colaborador<input data-k="employee" placeholder="João Bruno" value="' + escAttr(cfg.employee) + '"></label>' +
      '<div class="row"><button type="button" class="btn btn-primary btn-sm" id="altara-demo-apply">Aplicar</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="altara-demo-reset">Resetar</button></div>';
    document.body.appendChild(gear);
    document.body.appendChild(panel);
    gear.addEventListener('click', function () { panel.hidden = !panel.hidden; });
    panel.querySelector('#altara-demo-apply').addEventListener('click', function () {
      var next = {};
      panel.querySelectorAll('input').forEach(function (i) {
        var v = i.value.trim();
        if (v) next[i.getAttribute('data-k')] = v;
      });
      localStorage.setItem(P_KEY, JSON.stringify(next));
      location.reload();
    });
    panel.querySelector('#altara-demo-reset').addEventListener('click', function () {
      localStorage.removeItem(P_KEY);
      location.reload();
    });
  }

  /* ================= event delegation ================= */
  document.addEventListener('click', function (e) {
    var el = e.target;

    // lesson choice
    var choice = el.closest('.choice');
    if (choice && choice.closest('.choice-options')) { selectSingle(choice, '.choice'); return; }

    // lesson "confirmar resposta" -> show feedback first
    var lc = el.closest('.btn-primary');
    if (lc && lc.closest('.licao-actions') && !lc.dataset.revealed) {
      if (revealLessonFeedback(lc)) { e.preventDefault(); return; }
    }
    if (el.closest('.licao-feedback-trigger')) { e.preventDefault(); toast('Obrigado pelo feedback! (demo)'); return; }

    // onboarding single-select
    var opt = el.closest('.step-option');
    if (opt) {
      if (/opacity:\s*0?\.5/.test(opt.getAttribute('style') || '')) return;
      selectSingle(opt, '.step-option');
      return;
    }
    // onboarding chips (multi)
    var chip = el.closest('.chip');
    if (chip) {
      if (/adicionar/i.test(chip.textContent)) { toast('Adicione tarefas próprias no produto completo'); return; }
      chip.classList.toggle('selected');
      return;
    }

    // tabs / toggles (visual switch)
    var tab = el.closest('.tab, .apply-tab, .toggle-option');
    if (tab) {
      var group = tab.parentElement;
      [].forEach.call(group.children, function (c) { if (c.classList) c.classList.remove('active'); });
      tab.classList.add('active');
      return;
    }

    // floating assistant
    if (el.closest('.fab-close')) { openFab(false); return; }
    if (el.closest('.fab-send')) { e.preventDefault(); fabSend(); return; }
    if (el.closest('.fab')) { openFab(true); return; }

    // apply chat
    var sr = el.closest('.suggested-reply');
    if (sr) { e.preventDefault(); chatSay(sr.textContent.trim()); return; }
    if (el.closest('.send-btn')) { e.preventDefault(); chatSendFromInput(); return; }

    // copy
    var pc = el.closest('.prompt-copy, .prompt-card-action');
    if (!pc) {
      var b = el.closest('button, a');
      if (b && b.querySelector('use[href="#i-copy"]')) pc = b;
    }
    if (pc) { e.preventDefault(); doCopy(pc); return; }

    // ---- fallbacks ----
    var act = el.closest('button, a');
    if (!act) return;
    if (act.closest('#altara-demo-panel') || act.id === 'altara-demo-gear') return;
    if (act.classList.contains('active') &&
        (act.classList.contains('nav-item') || act.closest('.mockup-nav'))) { e.preventDefault(); return; }
    var href = act.getAttribute('href');
    var real = href && href !== '#' && href.slice(0, 11) !== 'javascript:';
    if (real) return;
    e.preventDefault();
    toast(messageFor(act));
  }, false);

  document.addEventListener('change', function (e) {
    if (e.target.classList && e.target.classList.contains('filter-select')) applyTeamFilters();
  }, false);

  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('.apply-search')) filterCards(e.target.value);
    else if (e.target.classList && e.target.classList.contains('recursos-search')) filterRecursos(e.target.value);
  }, false);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    if (e.target.closest && e.target.closest('.fab-input, .fab-input-wrapper')) { e.preventDefault(); fabSend(); }
    else if (e.target.closest && e.target.closest('.chat-input') && !e.shiftKey) { e.preventDefault(); chatSendFromInput(); }
  }, false);

  personalize();
  injectDemoBar();
  ensureFab();
})();
