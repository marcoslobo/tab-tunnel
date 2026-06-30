# Tab Tunnel

Uma extensão do Chrome que transforma uma aba aberta no **[Request Catcher](https://requestcatcher.com)** num túnel de webhooks para a sua máquina local — sem ngrok, sem túnel reverso, sem expor portas.

Enquanto a aba do catcher estiver aberta, todo request que chega no seu subdomínio é capturado pela extensão e **reenviado fielmente** (mesmo método, path, headers e body) para um endereço `localhost` que você configura.

```
serviço externo ──webhook──▶ seu-sub.requestcatcher.com (aba do Chrome)
                                        │
                                Tab Tunnel (extensão)
                                        │
                                replay fiel do request
                                        ▼
                              http://localhost:3000/...
```

## Como funciona

O Request Catcher entrega cada request recebido para o browser via WebSocket
(`wss://<sub>.requestcatcher.com/init-client`), num JSON que inclui o campo
`raw_request` — o HTTP request bruto completo. A extensão:

1. **`src/inject.js`** (mundo `MAIN`, em `document_start`) envolve `window.WebSocket`
   e observa as mensagens desse socket, sem interferir na página.
2. **`src/content.js`** (mundo isolado) repassa o payload capturado para o
   service worker.
3. **`src/background.js`** faz o parse do `raw_request`, remove headers
   hop-by-hop (`Host`, `Content-Length`, etc.) e refaz o request contra a base
   `localhost` configurada, preservando método, path, headers e body.

Só o service worker tem `host_permissions` para `localhost`, então o replay não
esbarra em CORS nem em mixed-content.

## Instalação (modo desenvolvedor)

1. Abra `chrome://extensions`.
2. Ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta deste repositório.

> Requer Chrome 111+ (uso de content scripts no mundo `MAIN`).

## Uso

1. Abra um subdomínio no Request Catcher, ex.: `https://meu-app.requestcatcher.com`.
2. Clique no ícone do **Tab Tunnel** e configure o **endereço local**
   (ex.: `http://localhost:3000`). Deixe o encaminhamento **ligado**.
3. Aponte o webhook do serviço externo para
   `https://meu-app.requestcatcher.com/qualquer/path`.
4. Cada request aparece na aba do catcher **e** é entregue em
   `http://localhost:3000/qualquer/path`.

O popup mostra as entregas recentes (status HTTP, latência, erros). O botão
**Enviar teste** dispara um POST de exemplo direto para a base configurada.

## Testando localmente

Suba o servidor de echo incluído e use o botão **Enviar teste** do popup (ou
mande um request real pelo catcher):

```bash
node test/echo-server.js 3000
```

Ele imprime método, path, headers e body de tudo que recebe.

## Permissões

| Permissão | Por quê |
| --- | --- |
| `storage` | Guardar configuração e histórico de entregas. |
| `host_permissions: http://localhost/*`, `http://127.0.0.1/*` | Fazer o replay dos webhooks para a sua máquina. |
| content scripts em `https://*.requestcatcher.com/*` | Observar o WebSocket do catcher. |

A extensão **não** lê nenhuma outra página e só envia dados para o `localhost`
que você configurar.

## Limitações (MVP)

- Suporta apenas o **Request Catcher**. A arquitetura permite generalizar para
  outras páginas captadoras depois.
- O `raw_request` é texto; bodies binários podem não ser reproduzidos byte a
  byte.
- Headers proibidos pela plataforma (ex.: `Host`) são definidos pelo próprio
  browser no request de replay.
