(() => {
    const CHAVES = {
        LOJA: "crm_duplo_loja_v1",
        ADVOCACIA: "crm_duplo_advocacia_v1",
        FLUXO: "crm_duplo_fluxo_caixa_v1",
        ABA_ATIVA: "crm_duplo_aba_ativa_v1"
    };

    const PWA_CONFIG = {
        swPath: "./admin-sw.js",
        swScope: "./"
    };

    const DADOS_INICIAIS_LOJA = {
        config: {
            nomeLoja: "RafaFit",
            whatsapp: "",
            horaIni: "08:00",
            horaFim: "18:00"
        },
        categorias: [
            { id: "conjuntos", nome: "Conjuntos", slug: "conjuntos" },
            { id: "leggings", nome: "Leggings", slug: "leggings" },
            { id: "tops-blusas", nome: "Tops & Blusas", slug: "tops-blusas" }
        ],
        produtos: [
            { id: "p-1", nome: "Conjunto Fitness Canelado", categoria: "conjuntos", preco: 189.9, estoque: 14, ativo: true },
            { id: "p-2", nome: "Legging Cintura Alta", categoria: "leggings", preco: 129.9, estoque: 22, ativo: true },
            { id: "p-3", nome: "Blusa Manga Longa Dry", categoria: "tops-blusas", preco: 99.9, estoque: 9, ativo: true }
        ],
        pedidos: [
            { id: "PED-1001", cliente: "Mariana Souza", entrega: "Retirada na loja", total: 189.9, status: "Confirmado" },
            { id: "PED-1002", cliente: "Fernanda Lima", entrega: "Entrega local", total: 229.8, status: "Pendente" }
        ]
    };

    const DADOS_INICIAIS_ADVOCACIA = {
        config: {
            nomeEscritorio: "",
            responsavel: "",
            registro: "",
            whatsapp: ""
        },
        agendamentos: [
            { id: "ag-1", dataHora: "2026-12-10 09:00", cliente: "Carlos Oliveira", assunto: "Consulta inicial", status: "confirmado" },
            { id: "ag-2", dataHora: "2026-12-11 14:00", cliente: "Ana Paula Santos", assunto: "Análise de documentação", status: "pendente" }
        ],
        artigos: [
            { id: "art-1", titulo: "Guia prático de organização documental", categoria: "Informativo", data: "2026-12-01", status: "Publicado" }
        ]
    };

    const DADOS_INICIAIS_FLUXO = [
        { id: "fc-1", perfil: "PJ - RafaFit", tipo: "entrada", descricao: "Vendas da semana — Loja RafaFit", valor: 1850.0 },
        { id: "fc-2", perfil: "PJ - RafaFit", tipo: "saida", descricao: "Reposição de estoque e embalagens", valor: 620.0 },
        { id: "fc-3", perfil: "PJ - Escritório de Advocacia", tipo: "entrada", descricao: "Honorários iniciais (exemplo)", valor: 2400.0 },
        { id: "fc-4", perfil: "PJ - Escritório de Advocacia", tipo: "saida", descricao: "Despesas operacionais do escritório", valor: 450.0 },
        { id: "fc-5", perfil: "PF", tipo: "saida", descricao: "Retirada / despesas pessoais", valor: 900.0 }
    ];

    const fmtMoeda = (valor) =>
        Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    function lerStorage(chave, fallback) {
        try {
            const bruto = localStorage.getItem(chave);
            return bruto ? JSON.parse(bruto) : fallback;
        } catch (err) {
            console.error("Erro ao ler localStorage:", chave, err);
            return fallback;
        }
    }

    function gravarStorage(chave, valor) {
        try {
            localStorage.setItem(chave, JSON.stringify(valor));
        } catch (err) {
            console.error("Erro ao gravar localStorage:", chave, err);
            exibirToast("Não foi possível salvar no navegador.", "erro");
        }
    }

    function inicializarDados() {
        if (!localStorage.getItem(CHAVES.LOJA)) {
            gravarStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
        }
        if (!localStorage.getItem(CHAVES.ADVOCACIA)) {
            gravarStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
        }
        if (!localStorage.getItem(CHAVES.FLUXO)) {
            gravarStorage(CHAVES.FLUXO, DADOS_INICIAIS_FLUXO);
        }
    }

    function exibirToast(mensagem, tipo = "ok") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const item = document.createElement("div");
        item.className = `toast toast-${tipo}`;
        item.textContent = mensagem;
        item.style.cssText = [
            "background:#1c1917",
            "color:#ffffff",
            "padding:10px 14px",
            "border-radius:10px",
            "font-size:.85rem",
            "margin-top:8px",
            "box-shadow:0 6px 20px rgba(0,0,0,.14)"
        ].join(";");

        container.appendChild(item);
        setTimeout(() => item.remove(), 3000);
    }

    async function registrarPWA() {
        if (!("serviceWorker" in navigator)) return;

        const ambienteSeguro =
            location.protocol === "https:" ||
            location.protocol === "http:" ||
            location.hostname === "localhost" ||
            location.hostname === "127.0.0.1" ||
            location.hostname === "[::1]";

        if (!ambienteSeguro) return;

        try {
            await navigator.serviceWorker.register(PWA_CONFIG.swPath, {
                scope: PWA_CONFIG.swScope
            });
        } catch (err) {
            console.warn("Service Worker não registrado:", err);
        }
    }

    function ativarAba(tabNome) {
        const navBtns = document.querySelectorAll(".nav-btn[data-tab]");
        const tabViews = document.querySelectorAll(".tab-view");
        const alvoId = `tab-${tabNome}`;
        const existeAlvo = Array.from(tabViews).some((sec) => sec.id === alvoId);
        const abaFinal = existeAlvo ? tabNome : "loja-dashboard";

        navBtns.forEach((btn) => {
            btn.classList.toggle("ativo", btn.dataset.tab === abaFinal);
        });

        tabViews.forEach((sec) => {
            sec.hidden = sec.id !== `tab-${abaFinal}`;
        });

        try {
            localStorage.setItem(CHAVES.ABA_ATIVA, abaFinal);
        } catch {
            // ignora restrição de storage
        }
    }

    function configurarNavegacao() {
        const btnMenu = document.getElementById("btn-menu-sanduiche");
        const backdrop = document.getElementById("backdrop");
        const navBtns = document.querySelectorAll(".nav-btn[data-tab]");

        const fecharMenu = () => {
            document.body.classList.remove("menu-aberto");
            btnMenu?.setAttribute("aria-expanded", "false");
        };

        btnMenu?.addEventListener("click", () => {
            const aberto = document.body.classList.toggle("menu-aberto");
            btnMenu.setAttribute("aria-expanded", String(aberto));
        });

        backdrop?.addEventListener("click", fecharMenu);

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") fecharMenu();
        });

        navBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
                ativarAba(btn.dataset.tab);
                fecharMenu();
            });
        });

        document.getElementById("btn-sair-proto")?.addEventListener("click", () => {
            exibirToast("Protótipo ativo sem bloqueio de login.");
        });

        const abaSalva = localStorage.getItem(CHAVES.ABA_ATIVA) || "loja-dashboard";
        ativarAba(abaSalva);
    }

    // =====================================================================
    // MÓDULO LOJA (LOCALSTORAGE)
    // =====================================================================
    function renderizarLoja() {
        const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
        const pedidos = loja.pedidos || [];
        const produtos = loja.produtos || [];
        const categorias = loja.categorias || [];

        const faturamento = pedidos.reduce((acc, p) => acc + Number(p.total || 0), 0);
        const ticketMedio = pedidos.length ? faturamento / pedidos.length : 0;

        const elFat = document.getElementById("loja-kpi-faturamento");
        const elPed = document.getElementById("loja-kpi-pedidos");
        const elProd = document.getElementById("loja-kpi-produtos");
        const elTick = document.getElementById("loja-kpi-ticket");

        if (elFat) elFat.textContent = fmtMoeda(faturamento);
        if (elPed) elPed.textContent = String(pedidos.length);
        if (elProd) elProd.textContent = String(produtos.length);
        if (elTick) elTick.textContent = fmtMoeda(ticketMedio);

        // Preencher filtro de categorias de produtos
        const selCat = document.getElementById("filtro-produto-categoria");
        if (selCat) {
            const valorAtual = selCat.value;
            selCat.innerHTML =
                `<option value="">Todas as categorias</option>` +
                categorias.map((c) => `<option value="${c.id}">${c.nome}</option>`).join("");
            selCat.value = valorAtual;
        }

        // Tabela de produtos
        const buscaProd = (document.getElementById("filtro-produto-busca")?.value || "").trim().toLowerCase();
        const catProd = document.getElementById("filtro-produto-categoria")?.value || "";
        const statusProd = document.getElementById("filtro-produto-status")?.value || "";

        const filtradosProd = produtos.filter((p) => {
            const okBusca = !buscaProd || (p.nome || "").toLowerCase().includes(buscaProd);
            const okCat = !catProd || p.categoria === catProd;
            const okStatus =
                !statusProd ||
                (statusProd === "ativo" && p.ativo !== false) ||
                (statusProd === "inativo" && p.ativo === false);
            return okBusca && okCat && okStatus;
        });

        const tbodyProd = document.getElementById("tbody-loja-produtos");
        if (tbodyProd) {
            tbodyProd.innerHTML = filtradosProd.length
                ? filtradosProd
                    .map((p) => {
                        const nomeCat = categorias.find((c) => c.id === p.categoria)?.nome || p.categoria || "–";
                        return `
                <tr>
                  <td><strong>${p.nome}</strong></td>
                  <td>${nomeCat}</td>
                  <td>${fmtMoeda(p.preco)}</td>
                  <td>${Number(p.estoque || 0)}</td>
                  <td>${p.ativo !== false ? "Ativo" : "Inativo"}</td>
                  <td>
                    <button type="button" class="btn btn-sec" data-acao="alternar-prod" data-id="${p.id}">
                      ${p.ativo !== false ? "Desativar" : "Ativar"}
                    </button>
                  </td>
                </tr>
              `;
                    })
                    .join("")
                : `<tr><td colspan="6">Nenhum produto cadastrado.</td></tr>`;
        }

        // Tabela de categorias
        const tbodyCat = document.getElementById("tbody-loja-categorias");
        if (tbodyCat) {
            tbodyCat.innerHTML = categorias.length
                ? categorias
                    .map((c) => {
                        const qtd = produtos.filter((p) => p.categoria === c.id).length;
                        return `
                <tr>
                  <td><strong>${c.nome}</strong></td>
                  <td><code>${c.slug || c.id}</code></td>
                  <td>${qtd}</td>
                  <td>–</td>
                </tr>
              `;
                    })
                    .join("")
                : `<tr><td colspan="4">Nenhuma categoria cadastrada.</td></tr>`;
        }

        // Tabela de pedidos
        const tbodyPed = document.getElementById("tbody-loja-pedidos");
        if (tbodyPed) {
            tbodyPed.innerHTML = pedidos.length
                ? pedidos
                    .map(
                        (ped) => `
                <tr>
                  <td><strong>${ped.id}</strong></td>
                  <td>${ped.cliente}</td>
                  <td>${ped.entrega}</td>
                  <td>${fmtMoeda(ped.total)}</td>
                  <td>${ped.status}</td>
                  <td>–</td>
                </tr>
              `
                    )
                    .join("")
                : `<tr><td colspan="6">Nenhum pedido registrado.</td></tr>`;
        }

        // Formulário de configurações da loja
        const cfg = loja.config || {};
        const setVal = (id, v) => {
            const el = document.getElementById(id);
            if (el && document.activeElement !== el) el.value = v || "";
        };
        setVal("cfg-loja-nome", cfg.nomeLoja);
        setVal("cfg-loja-whatsapp", cfg.whatsapp);
        setVal("cfg-loja-hora-ini", cfg.horaIni || "08:00");
        setVal("cfg-loja-hora-fim", cfg.horaFim || "18:00");

        // Lista rápida no PDV
        const pdvLista = document.getElementById("pdv-lista-produtos");
        const buscaPdv = (document.getElementById("pdv-busca-produto")?.value || "").trim().toLowerCase();
        if (pdvLista) {
            const itensPdv = produtos.filter(
                (p) => p.ativo !== false && (!buscaPdv || (p.nome || "").toLowerCase().includes(buscaPdv))
            );
            pdvLista.innerHTML = itensPdv.length
                ? itensPdv
                    .map(
                        (p) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--borda)">
                  <div>
                    <strong>${p.nome}</strong>
                    <div style="font-size:.82rem;color:var(--suave)">Estoque: ${p.estoque} • ${fmtMoeda(p.preco)}</div>
                  </div>
                  <button type="button" class="btn btn-sec" data-acao="pdv-vender-item" data-id="${p.id}">
                    Vender 1 un.
                  </button>
                </div>
              `
                    )
                    .join("")
                : `<p style="color:var(--suave);margin-top:10px">Nenhuma peça encontrada para o PDV.</p>`;
        }
    }

    function registrarVendaRapidaLoja(produto, formaPagamento, cliente) {
        const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
        const preco = Number(produto.preco || 0);
        const novoPedido = {
            id: `PED-${Math.floor(1000 + Math.random() * 9000)}`,
            cliente: cliente || "Cliente Balcão (PDV)",
            entrega: `PDV (${formaPagamento})`,
            total: preco,
            status: "Concluído"
        };

        loja.pedidos = [novoPedido, ...(loja.pedidos || [])];
        loja.produtos = (loja.produtos || []).map((p) =>
            p.id === produto.id ? { ...p, estoque: Math.max(0, Number(p.estoque || 0) - 1) } : p
        );
        gravarStorage(CHAVES.LOJA, loja);

        // Espelha entrada no Fluxo de Caixa PJ - RafaFit
        const fluxo = lerStorage(CHAVES.FLUXO, DADOS_INICIAIS_FLUXO);
        fluxo.unshift({
            id: `fc-${Date.now()}`,
            perfil: "PJ - RafaFit",
            tipo: "entrada",
            descricao: `Venda PDV (${formaPagamento}) — ${produto.nome}`,
            valor: preco
        });
        gravarStorage(CHAVES.FLUXO, fluxo);

        renderizarLoja();
        renderizarFluxoCaixa();
        exibirToast(`Venda de ${produto.nome} registrada no PDV e no caixa RafaFit.`);
    }

    function configurarLoja() {
        ["filtro-produto-busca", "filtro-produto-categoria", "filtro-produto-status", "pdv-busca-produto"].forEach((id) => {
            document.getElementById(id)?.addEventListener("input", renderizarLoja);
            document.getElementById(id)?.addEventListener("change", renderizarLoja);
        });

        document.getElementById("btn-novo-produto")?.addEventListener("click", () => {
            const nome = prompt("Nome do produto:");
            if (!nome || !nome.trim()) return;
            const precoRaw = prompt("Preço em reais (ex.: 149.90):");
            const preco = parseFloat((precoRaw || "0").replace(",", "."));
            if (isNaN(preco) || preco <= 0) {
                exibirToast("Informe um preço válido.", "erro");
                return;
            }
            const estoque = parseInt(prompt("Quantidade em estoque:", "10") || "0", 10) || 0;
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            const catPadrao = loja.categorias?.[0]?.id || "conjuntos";
            loja.produtos.unshift({
                id: `p-${Date.now()}`,
                nome: nome.trim(),
                categoria: catPadrao,
                preco,
                estoque,
                ativo: true
            });
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Produto adicionado ao catálogo.");
        });

        document.getElementById("btn-nova-categoria")?.addEventListener("click", () => {
            const nome = prompt("Nome da nova categoria:");
            if (!nome || !nome.trim()) return;
            const slug = nome
                .trim()
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-");
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            loja.categorias.push({ id: slug || `cat-${Date.now()}`, nome: nome.trim(), slug });
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Categoria criada.");
        });

        document.getElementById("btn-novo-cupom")?.addEventListener("click", () => {
            const codigo = prompt("Código do cupom (ex.: RAFA10):");
            if (!codigo || !codigo.trim()) return;
            exibirToast(`Cupom "${codigo.trim().toUpperCase()}" registrado no protótipo.`);
        });

        document.getElementById("tbody-loja-produtos")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='alternar-prod']");
            if (!btn) return;
            const id = btn.dataset.id;
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            loja.produtos = loja.produtos.map((p) => (p.id === id ? { ...p, ativo: p.ativo === false } : p));
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
        });

        document.getElementById("pdv-lista-produtos")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='pdv-vender-item']");
            if (!btn) return;
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            const prod = loja.produtos.find((p) => p.id === btn.dataset.id);
            if (!prod) return;
            const forma = document.getElementById("pdv-forma-pagamento")?.value || "PIX";
            const cliente = (document.getElementById("pdv-cliente-nome")?.value || "").trim();
            registrarVendaRapidaLoja(prod, forma, cliente);
        });

        document.getElementById("btn-pdv-finalizar")?.addEventListener("click", () => {
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            const busca = (document.getElementById("pdv-busca-produto")?.value || "").trim().toLowerCase();
            const prod =
                loja.produtos.find((p) => p.ativo !== false && (!busca || (p.nome || "").toLowerCase().includes(busca))) ||
                loja.produtos.find((p) => p.ativo !== false);
            if (!prod) {
                exibirToast("Nenhum produto ativo disponível para venda.", "erro");
                return;
            }
            const forma = document.getElementById("pdv-forma-pagamento")?.value || "PIX";
            const cliente = (document.getElementById("pdv-cliente-nome")?.value || "").trim();
            registrarVendaRapidaLoja(prod, forma, cliente);
        });

        document.getElementById("form-loja-config")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const loja = lerStorage(CHAVES.LOJA, DADOS_INICIAIS_LOJA);
            loja.config = {
                nomeLoja: (document.getElementById("cfg-loja-nome")?.value || "").trim() || "RafaFit",
                whatsapp: (document.getElementById("cfg-loja-whatsapp")?.value || "").trim(),
                horaIni: document.getElementById("cfg-loja-hora-ini")?.value || "08:00",
                horaFim: document.getElementById("cfg-loja-hora-fim")?.value || "18:00"
            };
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Configurações da loja salvas.");
        });

        renderizarLoja();
    }

    // =====================================================================
    // MÓDULO ADVOCACIA (LOCALSTORAGE)
    // =====================================================================
    function renderizarAdvocacia() {
        const jur = lerStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
        const agendamentos = jur.agendamentos || [];
        const artigos = jur.artigos || [];

        const concluidos = agendamentos.filter((a) => a.status === "concluido").length;
        const pendentes = agendamentos.filter((a) => a.status === "pendente").length;

        const setTxt = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = String(txt);
        };

        setTxt("jur-kpi-semana", concluidos);
        setTxt("jur-kpi-mes", concluidos);
        setTxt("jur-kpi-total", concluidos);
        setTxt("jur-kpi-pendentes", pendentes);

        const buscaAg = (document.getElementById("busca-agendamento")?.value || "").trim().toLowerCase();
        const statusAg = document.getElementById("filtro-status-agendamento")?.value || "";
        const dataAg = document.getElementById("filtro-data-agendamento")?.value || "";

        const filtradosAg = agendamentos.filter((a) => {
            const okBusca =
                !buscaAg ||
                (a.cliente || "").toLowerCase().includes(buscaAg) ||
                (a.assunto || "").toLowerCase().includes(buscaAg);
            const okStatus = !statusAg || a.status === statusAg;
            const okData = !dataAg || (a.dataHora || "").startsWith(dataAg);
            return okBusca && okStatus && okData;
        });

        const tbodyAg = document.getElementById("tbody-agendamentos");
        if (tbodyAg) {
            tbodyAg.innerHTML = filtradosAg.length
                ? filtradosAg
                    .map(
                        (a) => `
                <tr>
                  <td>${a.dataHora}</td>
                  <td><strong>${a.cliente}</strong></td>
                  <td>${a.assunto}</td>
                  <td>${a.status}</td>
                  <td>
                    <button type="button" class="btn btn-sec" data-acao="concluir-ag" data-id="${a.id}">
                      Concluir
                    </button>
                  </td>
                </tr>
              `
                    )
                    .join("")
                : `<tr><td colspan="5">Nenhum agendamento encontrado.</td></tr>`;
        }

        const tbodyArt = document.getElementById("tbody-artigos");
        if (tbodyArt) {
            tbodyArt.innerHTML = artigos.length
                ? artigos
                    .map(
                        (art) => `
                <tr>
                  <td><strong>${art.titulo}</strong></td>
                  <td>${art.categoria}</td>
                  <td>${art.data}</td>
                  <td>${art.status}</td>
                  <td>–</td>
                </tr>
              `
                    )
                    .join("")
                : `<tr><td colspan="5">Nenhum artigo publicado.</td></tr>`;
        }

        const cfg = jur.config || {};
        const setVal = (id, v) => {
            const el = document.getElementById(id);
            if (el && document.activeElement !== el) el.value = v || "";
        };
        setVal("cfg-jur-nome", cfg.nomeEscritorio);
        setVal("cfg-jur-responsavel", cfg.responsavel);
        setVal("cfg-jur-registro", cfg.registro);
        setVal("cfg-jur-whatsapp", cfg.whatsapp);
    }

    function configurarAdvocacia() {
        ["busca-agendamento", "filtro-status-agendamento", "filtro-data-agendamento"].forEach((id) => {
            document.getElementById(id)?.addEventListener("input", renderizarAdvocacia);
            document.getElementById(id)?.addEventListener("change", renderizarAdvocacia);
        });

        document.getElementById("btn-novo-agendamento")?.addEventListener("click", () => {
            const cliente = prompt("Nome do cliente:");
            if (!cliente || !cliente.trim()) return;
            const assunto = prompt("Área / assunto do atendimento:") || "Atendimento jurídico";
            const dataHora = prompt("Data e horário (ex.: 2026-12-15 10:00):", "2026-12-15 10:00") || "2026-12-15 10:00";
            const jur = lerStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
            jur.agendamentos.unshift({
                id: `ag-${Date.now()}`,
                dataHora: dataHora.trim(),
                cliente: cliente.trim(),
                assunto: assunto.trim(),
                status: "pendente"
            });
            gravarStorage(CHAVES.ADVOCACIA, jur);
            renderizarAdvocacia();
            exibirToast("Agendamento adicionado.");
        });

        document.getElementById("tbody-agendamentos")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='concluir-ag']");
            if (!btn) return;
            const jur = lerStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
            jur.agendamentos = jur.agendamentos.map((a) =>
                a.id === btn.dataset.id ? { ...a, status: "concluido" } : a
            );
            gravarStorage(CHAVES.ADVOCACIA, jur);
            renderizarAdvocacia();
            exibirToast("Atendimento marcado como concluído.");
        });

        document.getElementById("btn-novo-artigo")?.addEventListener("click", () => {
            const titulo = prompt("Título do artigo:");
            if (!titulo || !titulo.trim()) return;
            const categoria = prompt("Categoria:", "Informativo") || "Informativo";
            const jur = lerStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
            jur.artigos.unshift({
                id: `art-${Date.now()}`,
                titulo: titulo.trim(),
                categoria: categoria.trim(),
                data: new Date().toISOString().slice(0, 10),
                status: "Rascunho"
            });
            gravarStorage(CHAVES.ADVOCACIA, jur);
            renderizarAdvocacia();
            exibirToast("Artigo salvo como rascunho.");
        });

        document.getElementById("form-jur-config")?.addEventListener("submit", (e) => {
            e.preventDefault();
            const jur = lerStorage(CHAVES.ADVOCACIA, DADOS_INICIAIS_ADVOCACIA);
            jur.config = {
                nomeEscritorio: (document.getElementById("cfg-jur-nome")?.value || "").trim(),
                responsavel: (document.getElementById("cfg-jur-responsavel")?.value || "").trim(),
                registro: (document.getElementById("cfg-jur-registro")?.value || "").trim(),
                whatsapp: (document.getElementById("cfg-jur-whatsapp")?.value || "").trim()
            };
            gravarStorage(CHAVES.ADVOCACIA, jur);
            renderizarAdvocacia();
            exibirToast("Dados do escritório salvos.");
        });

        renderizarAdvocacia();
    }

    // =====================================================================
    // MÓDULO FLUXO DE CAIXA (PF E PJ: RAFAFIT / ESCRITÓRIO DE ADVOCACIA)
    // =====================================================================
    let perfilFluxoAtivo = "todos";

    function renderizarFluxoCaixa() {
        const tbody = document.getElementById("tbody-fluxo");
        const elEntradas = document.getElementById("fc-entradas");
        const elSaidas = document.getElementById("fc-saidas");
        const elSaldo = document.getElementById("fc-saldo");
        if (!tbody) return;

        const todos = lerStorage(CHAVES.FLUXO, DADOS_INICIAIS_FLUXO);
        const filtrados =
            perfilFluxoAtivo === "todos"
                ? todos
                : todos.filter((item) => item.perfil === perfilFluxoAtivo);

        const entradas = filtrados
            .filter((i) => i.tipo === "entrada")
            .reduce((acc, i) => acc + Number(i.valor || 0), 0);
        const saidas = filtrados
            .filter((i) => i.tipo === "saida")
            .reduce((acc, i) => acc + Number(i.valor || 0), 0);

        if (elEntradas) elEntradas.textContent = fmtMoeda(entradas);
        if (elSaidas) elSaidas.textContent = fmtMoeda(saidas);
        if (elSaldo) elSaldo.textContent = fmtMoeda(entradas - saidas);

        tbody.innerHTML = filtrados.length
            ? filtrados
                .map(
                    (item) => `
              <tr>
                <td>${item.perfil}</td>
                <td>${item.descricao}</td>
                <td class="${item.tipo}">${item.tipo === "entrada" ? "Entrada" : "Saída"}</td>
                <td class="${item.tipo}">${fmtMoeda(item.valor)}</td>
                <td>
                  <button type="button" class="btn btn-sec" data-acao="excluir-fc" data-id="${item.id}">
                    Excluir
                  </button>
                </td>
              </tr>
            `
                )
                .join("")
            : `<tr><td colspan="5">Nenhum lançamento para este perfil.</td></tr>`;
    }

    function configurarFluxoCaixa() {
        const form = document.getElementById("form-fluxo");
        const tbody = document.getElementById("tbody-fluxo");

        document.querySelectorAll("#filtros-fluxo button[data-perfil]").forEach((btn) => {
            btn.addEventListener("click", () => {
                perfilFluxoAtivo = btn.dataset.perfil;
                document
                    .querySelectorAll("#filtros-fluxo button[data-perfil]")
                    .forEach((b) => b.classList.toggle("ativo", b === btn));
                renderizarFluxoCaixa();
            });
        });

        form?.addEventListener("submit", (e) => {
            e.preventDefault();
            const perfil = document.getElementById("fc-perfil")?.value || "PF";
            const tipo = document.getElementById("fc-tipo")?.value || "entrada";
            const descricao = (document.getElementById("fc-descricao")?.value || "").trim();
            const valor = parseFloat(document.getElementById("fc-valor")?.value);

            if (!descricao || isNaN(valor) || valor <= 0) {
                exibirToast("Informe descrição e valor maior que zero.", "erro");
                return;
            }

            const lista = lerStorage(CHAVES.FLUXO, DADOS_INICIAIS_FLUXO);
            lista.unshift({
                id: `fc-${Date.now()}`,
                perfil,
                tipo,
                descricao,
                valor
            });
            gravarStorage(CHAVES.FLUXO, lista);

            form.reset();
            const selPerfil = document.getElementById("fc-perfil");
            if (selPerfil) selPerfil.value = perfil;

            renderizarFluxoCaixa();
            exibirToast("Lançamento adicionado ao Fluxo de Caixa.");
        });

        tbody?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='excluir-fc']");
            if (!btn) return;
            const lista = lerStorage(CHAVES.FLUXO, DADOS_INICIAIS_FLUXO).filter((item) => item.id !== btn.dataset.id);
            gravarStorage(CHAVES.FLUXO, lista);
            renderizarFluxoCaixa();
            exibirToast("Lançamento removido.");
        });

        renderizarFluxoCaixa();
    }

    document.addEventListener("DOMContentLoaded", () => {
        inicializarDados();
        registrarPWA();
        configurarNavegacao();
        configurarLoja();
        configurarAdvocacia();
        configurarFluxoCaixa();
    });
})();