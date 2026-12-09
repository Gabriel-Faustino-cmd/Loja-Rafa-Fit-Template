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
        colecoes: [
            {
                id: "col-lancamento",
                nome: "Lançamento Essential",
                slug: "lancamento-essential",
                produtosIds: ["p-1"]
            }
        ],
        produtos: [
            {
                id: "p-1",
                nome: "Conjunto Fitness Canelado",
                categoria: "conjuntos",
                colecoes: ["col-lancamento"],
                preco: 189.9,
                estoque: 14,
                ativo: true
            },
            {
                id: "p-2",
                nome: "Legging Cintura Alta",
                categoria: "leggings",
                colecoes: [],
                preco: 129.9,
                estoque: 22,
                ativo: true
            },
            {
                id: "p-3",
                nome: "Blusa Manga Longa Dry",
                categoria: "tops-blusas",
                colecoes: [],
                preco: 99.9,
                estoque: 9,
                ativo: true
            }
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

    function gerarSlug(texto) {
        return (texto || "")
            .toString()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-");
    }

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

    function obterDadosLoja() {
        const salvo = lerStorage(CHAVES.LOJA, null);
        if (!salvo) return JSON.parse(JSON.stringify(DADOS_INICIAIS_LOJA));
        return {
            ...JSON.parse(JSON.stringify(DADOS_INICIAIS_LOJA)),
            ...salvo,
            config: { ...DADOS_INICIAIS_LOJA.config, ...(salvo.config || {}) },
            categorias: Array.isArray(salvo.categorias) ? salvo.categorias : [...DADOS_INICIAIS_LOJA.categorias],
            colecoes: Array.isArray(salvo.colecoes) ? salvo.colecoes : [],
            produtos: Array.isArray(salvo.produtos) ? salvo.produtos : [],
            pedidos: Array.isArray(salvo.pedidos) ? salvo.pedidos : []
        };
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

        const ehMobile = () => window.innerWidth <= 900;

        const fecharMenus = () => {
            document.body.classList.remove("menu-aberto");
            if (ehMobile()) {
                btnMenu?.setAttribute("aria-expanded", "false");
            } else {
                const recolhida = document.body.classList.contains("sidebar-recolhida");
                btnMenu?.setAttribute("aria-expanded", String(!recolhida));
            }
        };

        btnMenu?.addEventListener("click", () => {
            if (ehMobile()) {
                document.body.classList.remove("sidebar-recolhida");
                const aberto = document.body.classList.toggle("menu-aberto");
                btnMenu.setAttribute("aria-expanded", String(aberto));
            } else {
                document.body.classList.remove("menu-aberto");
                const recolhida = document.body.classList.toggle("sidebar-recolhida");
                btnMenu.setAttribute("aria-expanded", String(!recolhida));
            }
        });

        backdrop?.addEventListener("click", fecharMenus);

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") fecharMenus();
        });

        navBtns.forEach((btn) => {
            btn.addEventListener("click", () => {
                ativarAba(btn.dataset.tab);
                if (ehMobile()) {
                    document.body.classList.remove("menu-aberto");
                    btnMenu?.setAttribute("aria-expanded", "false");
                }
            });
        });

        document.getElementById("btn-sair-proto")?.addEventListener("click", () => {
            exibirToast("Protótipo ativo sem bloqueio de login.");
        });

        const abaSalva = localStorage.getItem(CHAVES.ABA_ATIVA) || "loja-dashboard";
        ativarAba(abaSalva);
    }

    // =====================================================================
    // MÓDULO LOJA: COLEÇÕES, CATEGORIAS, PRODUTOS, PDV E PEDIDOS
    // =====================================================================
    function resetarFormularioColecao() {
        const idEl = document.getElementById("colecao-id-edicao");
        const nomeEl = document.getElementById("colecao-nome");
        const slugEl = document.getElementById("colecao-slug");
        const btnCancelar = document.getElementById("btn-cancelar-edicao-colecao");
        if (idEl) idEl.value = "";
        if (nomeEl) nomeEl.value = "";
        if (slugEl) slugEl.value = "";
        if (btnCancelar) btnCancelar.hidden = true;
    }

    function preencherFormularioColecao(colecao) {
        if (!colecao) return;
        const idEl = document.getElementById("colecao-id-edicao");
        const nomeEl = document.getElementById("colecao-nome");
        const slugEl = document.getElementById("colecao-slug");
        const btnCancelar = document.getElementById("btn-cancelar-edicao-colecao");
        if (idEl) idEl.value = colecao.id;
        if (nomeEl) nomeEl.value = colecao.nome || "";
        if (slugEl) slugEl.value = colecao.slug || "";
        if (btnCancelar) btnCancelar.hidden = false;
        nomeEl?.focus();
    }

    function renderizarColecoesECategorias(loja) {
        const categorias = loja.categorias || [];
        const colecoes = loja.colecoes || [];
        const produtos = loja.produtos || [];

        // Selects de vínculo na aba Coleções e Categorias
        const selCol = document.getElementById("vincular-colecao-select");
        if (selCol) {
            const atualCol = selCol.value;
            selCol.innerHTML =
                `<option value="">Selecione uma coleção...</option>` +
                colecoes.map((c) => `<option value="${c.id}">${c.nome}</option>`).join("");
            selCol.value = colecoes.some((c) => c.id === atualCol) ? atualCol : (colecoes[0]?.id || "");
        }

        const selProd = document.getElementById("vincular-produto-select");
        if (selProd) {
            const atualProd = selProd.value;
            selProd.innerHTML =
                `<option value="">Selecione um produto...</option>` +
                produtos.map((p) => `<option value="${p.id}">${p.nome}</option>`).join("");
            selProd.value = produtos.some((p) => p.id === atualProd) ? atualProd : (produtos[0]?.id || "");
        }

        const selCatFiltro = document.getElementById("vincular-categoria-filtro-select");
        if (selCatFiltro) {
            const atualCatF = selCatFiltro.value;
            selCatFiltro.innerHTML =
                `<option value="">Categoria de filtro (opcional)...</option>` +
                categorias.map((cat) => `<option value="${cat.id}">Filtro: ${cat.nome}</option>`).join("");
            selCatFiltro.value = categorias.some((cat) => cat.id === atualCatF) ? atualCatF : "";
        }

        // Tabela de coleções e produtos vinculados
        const tbodyCol = document.getElementById("tbody-loja-colecoes");
        if (tbodyCol) {
            tbodyCol.innerHTML = colecoes.length
                ? colecoes
                    .map((col) => {
                        const idsVinculados = Array.isArray(col.produtosIds) ? col.produtosIds : [];
                        const chips = idsVinculados.length
                            ? idsVinculados
                                .map((pid) => {
                                    const prod = produtos.find((p) => p.id === pid);
                                    const nomeProd = prod ? prod.nome : pid;
                                    const catNome = prod
                                        ? categorias.find((cat) => cat.id === prod.categoria)?.nome || prod.categoria
                                        : "";
                                    return `
                        <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 8px;margin:2px;border-radius:999px;background:var(--surface);border:1px solid var(--borda);font-size:.78rem;">
                          <span>${nomeProd}${catNome ? ` (${catNome})` : ""}</span>
                          <button type="button" data-acao="desvincular-prod-col" data-col-id="${col.id}" data-prod-id="${pid}" title="Remover produto da coleção" style="border:0;background:transparent;color:var(--erro);cursor:pointer;font-weight:700;">&times;</button>
                        </span>
                      `;
                                })
                                .join("")
                            : `<span style="color:var(--suave);font-size:.82rem;">Nenhum produto vinculado</span>`;

                        return `
                <tr>
                  <td><strong>${col.nome}</strong></td>
                  <td><code>${col.slug || col.id}</code></td>
                  <td style="white-space:normal;min-width:220px;">${chips}</td>
                  <td>
                    <button type="button" class="btn btn-sec" data-acao="editar-colecao" data-id="${col.id}">Editar</button>
                    <button type="button" class="btn btn-sec" data-acao="remover-colecao" data-id="${col.id}">Remover</button>
                  </td>
                </tr>
              `;
                    })
                    .join("")
                : `<tr><td colspan="4">Nenhuma coleção cadastrada.</td></tr>`;
        }

        // Tabela de categorias de filtro da loja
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
                  <td>
                    <button type="button" class="btn btn-sec" data-acao="remover-categoria" data-id="${c.id}">Remover</button>
                  </td>
                </tr>
              `;
                    })
                    .join("")
                : `<tr><td colspan="4">Nenhuma categoria cadastrada.</td></tr>`;
        }
    }

    function renderizarLoja() {
        const loja = obterDadosLoja();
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

        // Filtro de categorias em Produtos & Estoque
        const selCatFiltroProd = document.getElementById("filtro-produto-categoria");
        if (selCatFiltroProd) {
            const valorAtual = selCatFiltroProd.value;
            selCatFiltroProd.innerHTML =
                `<option value="">Todas as categorias</option>` +
                categorias.map((c) => `<option value="${c.id}">${c.nome}</option>`).join("");
            selCatFiltroProd.value = valorAtual;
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

        renderizarColecoesECategorias(loja);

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

        // Tabela de vendas registradas no PDV
        const tbodyPdvVendas = document.getElementById("tbody-pdv-vendas");
        if (tbodyPdvVendas) {
            const vendasPdv = pedidos.filter((ped) => String(ped.entrega || "").includes("PDV"));
            tbodyPdvVendas.innerHTML = vendasPdv.length
                ? vendasPdv
                    .map(
                        (v) => `
                <tr>
                  <td><strong>${v.id}</strong></td>
                  <td>${v.cliente}</td>
                  <td>${v.entrega}</td>
                  <td>${fmtMoeda(v.total)}</td>
                </tr>
              `
                    )
                    .join("")
                : `<tr><td colspan="4">Nenhuma venda registrada no PDV ainda.</td></tr>`;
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
        const loja = obterDadosLoja();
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

    function configurarColecoesECategorias() {
        const formCol = document.getElementById("form-colecao");
        const nomeColInput = document.getElementById("colecao-nome");
        const slugColInput = document.getElementById("colecao-slug");

        nomeColInput?.addEventListener("input", () => {
            if (slugColInput && !document.getElementById("colecao-id-edicao")?.value) {
                slugColInput.value = gerarSlug(nomeColInput.value);
            }
        });

        document.getElementById("btn-nova-colecao")?.addEventListener("click", () => {
            resetarFormularioColecao();
            nomeColInput?.focus();
        });

        document.getElementById("btn-cancelar-edicao-colecao")?.addEventListener("click", resetarFormularioColecao);

        formCol?.addEventListener("submit", (e) => {
            e.preventDefault();
            const nome = (nomeColInput?.value || "").trim();
            if (!nome) {
                exibirToast("Informe o nome da coleção.", "erro");
                return;
            }
            const slug = gerarSlug(slugColInput?.value || nome) || `colecao-${Date.now()}`;
            const idEdicao = (document.getElementById("colecao-id-edicao")?.value || "").trim();
            const loja = obterDadosLoja();

            if (idEdicao) {
                loja.colecoes = loja.colecoes.map((c) => (c.id === idEdicao ? { ...c, nome, slug } : c));
                exibirToast("Coleção atualizada.");
            } else {
                loja.colecoes.unshift({
                    id: `col-${Date.now()}`,
                    nome,
                    slug,
                    produtosIds: []
                });
                exibirToast("Coleção criada.");
            }

            gravarStorage(CHAVES.LOJA, loja);
            resetarFormularioColecao();
            renderizarLoja();
        });

        document.getElementById("btn-vincular-produto-colecao")?.addEventListener("click", () => {
            const colId = document.getElementById("vincular-colecao-select")?.value || "";
            const prodId = document.getElementById("vincular-produto-select")?.value || "";
            const catFiltroId = document.getElementById("vincular-categoria-filtro-select")?.value || "";

            if (!colId || !prodId) {
                exibirToast("Selecione uma coleção e um produto.", "erro");
                return;
            }

            const loja = obterDadosLoja();
            const col = loja.colecoes.find((c) => c.id === colId);
            const prod = loja.produtos.find((p) => p.id === prodId);
            if (!col || !prod) return;

            col.produtosIds = Array.isArray(col.produtosIds) ? col.produtosIds : [];
            if (!col.produtosIds.includes(prodId)) {
                col.produtosIds.push(prodId);
            }

            prod.colecoes = Array.isArray(prod.colecoes) ? prod.colecoes : [];
            if (!prod.colecoes.includes(colId)) {
                prod.colecoes.push(colId);
            }

            if (catFiltroId) {
                prod.categoria = catFiltroId;
            }

            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast(
                catFiltroId
                    ? `Produto vinculado à coleção e direcionado para o filtro "${catFiltroId}".`
                    : "Produto vinculado à coleção."
            );
        });

        document.getElementById("tbody-loja-colecoes")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao]");
            if (!btn) return;
            const acao = btn.dataset.acao;
            const loja = obterDadosLoja();

            if (acao === "editar-colecao") {
                const col = loja.colecoes.find((c) => c.id === btn.dataset.id);
                preencherFormularioColecao(col);
            } else if (acao === "remover-colecao") {
                const colId = btn.dataset.id;
                loja.colecoes = loja.colecoes.filter((c) => c.id !== colId);
                loja.produtos = loja.produtos.map((p) => ({
                    ...p,
                    colecoes: (p.colecoes || []).filter((id) => id !== colId)
                }));
                gravarStorage(CHAVES.LOJA, loja);
                resetarFormularioColecao();
                renderizarLoja();
                exibirToast("Coleção removida.");
            } else if (acao === "desvincular-prod-col") {
                const colId = btn.dataset.colId;
                const prodId = btn.dataset.prodId;
                loja.colecoes = loja.colecoes.map((c) =>
                    c.id === colId ? { ...c, produtosIds: (c.produtosIds || []).filter((id) => id !== prodId) } : c
                );
                loja.produtos = loja.produtos.map((p) =>
                    p.id === prodId ? { ...p, colecoes: (p.colecoes || []).filter((id) => id !== colId) } : p
                );
                gravarStorage(CHAVES.LOJA, loja);
                renderizarLoja();
                exibirToast("Produto removido da coleção.");
            }
        });

        document.getElementById("btn-nova-categoria")?.addEventListener("click", () => {
            const nome = prompt("Nome da categoria de filtro:");
            if (!nome || !nome.trim()) return;
            const slug = gerarSlug(nome) || `cat-${Date.now()}`;
            const loja = obterDadosLoja();
            if (loja.categorias.some((c) => c.id === slug)) {
                exibirToast("Já existe uma categoria com esse identificador.", "erro");
                return;
            }
            loja.categorias.push({ id: slug, nome: nome.trim(), slug });
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Categoria de filtro criada.");
        });

        document.getElementById("tbody-loja-categorias")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='remover-categoria']");
            if (!btn) return;
            const catId = btn.dataset.id;
            const loja = obterDadosLoja();
            loja.categorias = loja.categorias.filter((c) => c.id !== catId);
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Categoria removida.");
        });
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
            const loja = obterDadosLoja();
            const catPadrao = loja.categorias?.[0]?.id || "conjuntos";
            loja.produtos.unshift({
                id: `p-${Date.now()}`,
                nome: nome.trim(),
                categoria: catPadrao,
                colecoes: [],
                preco,
                estoque,
                ativo: true
            });
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
            exibirToast("Produto adicionado ao catálogo.");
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
            const loja = obterDadosLoja();
            loja.produtos = loja.produtos.map((p) => (p.id === id ? { ...p, ativo: p.ativo === false } : p));
            gravarStorage(CHAVES.LOJA, loja);
            renderizarLoja();
        });

        document.getElementById("pdv-lista-produtos")?.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-acao='pdv-vender-item']");
            if (!btn) return;
            const loja = obterDadosLoja();
            const prod = loja.produtos.find((p) => p.id === btn.dataset.id);
            if (!prod) return;
            const forma = document.getElementById("pdv-forma-pagamento")?.value || "PIX";
            const cliente = (document.getElementById("pdv-cliente-nome")?.value || "").trim();
            registrarVendaRapidaLoja(prod, forma, cliente);
        });

        document.getElementById("btn-pdv-finalizar")?.addEventListener("click", () => {
            const loja = obterDadosLoja();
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
            const loja = obterDadosLoja();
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

        configurarColecoesECategorias();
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

        function ocultarPreloader() {
                const preloader = document.getElementById("preloader");
                if (!preloader) return;
                preloader.classList.add("oculto");
                setTimeout(() => {
                        preloader.hidden = true;
                        preloader.style.display = "none";
                }, 320);
        }

        document.addEventListener("DOMContentLoaded", () => {
                try {
                        inicializarDados();
                        registrarPWA();
                        configurarNavegacao();
                        configurarLoja();
                        configurarAdvocacia();
                        configurarFluxoCaixa();
                } catch (err) {
                        console.error("Erro na inicialização do painel:", err);
                } finally {
                        setTimeout(ocultarPreloader, 450);
                }
        });

        window.addEventListener("load", () => {
                setTimeout(ocultarPreloader, 250);
        });
})();