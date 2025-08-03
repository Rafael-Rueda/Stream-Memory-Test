# 📦 Stream Pagination no Frontend – Evitando DOM Explosion

Este repositório demonstra técnicas para lidar com **grandes volumes de dados recebidos via streams** no frontend sem travar o navegador, estourar a memória ou causar **DOM Explosion**.

## 🚀 Objetivo

Mostrar como **backend e frontend compartilham a responsabilidade** no consumo de streams, aplicando paginação e controle de renderização diretamente no cliente para evitar:

-   **Travamentos** por excesso de elementos no DOM.
-   **Memory leaks** ao armazenar dados desnecessariamente.
-   **UI freeze** causado por loops que monopolizam a main thread.

## 🔍 Problema

Não adianta o backend enviar dados em chunks otimizados se o frontend **renderiza ou armazena tudo de uma vez**.  
Por exemplo, exibir **400MB de texto (~1 milhão de linhas)** diretamente no DOM causa:

-   DOM excessivamente grande (explosão de nós HTML).
-   Uso de memória no navegador acima do suportado.
-   Interface completamente travada.

## 🛠 Técnicas demonstradas

-   **Renderização parcial de chunks** – exibir apenas 1 a cada N pedaços recebidos.
-   **Limite de tamanho do DOM** – truncamento automático de conteúdo antigo.
-   **Uso inteligente do Garbage Collector** – processar e descartar dados imediatamente, sem guardar em arrays.
-   **Yield de controle com `setTimeout(0)`** – manter a interface responsiva durante loops intensos.

## 📜 Código exemplo

```js
// Exibe apenas alguns chunks, descartando o resto
if (stats.chunks % displayInterval === 0) {
    const text = decoder.decode(value, { stream: true });
    addToResult(`--- Chunk ${stats.chunks} ---\n${text}\n`);
}

// Trunca DOM se ficar muito grande
if (resultDiv.textContent.length > maxLength) {
    resultDiv.textContent = resultDiv.textContent.slice(-(maxLength * 0.8));
}

// Yield de controle para manter a UI responsiva
await new Promise((r) => setTimeout(r, 100));
```

## 📈 Benefícios

-   DOM controlado e leve, mesmo com **streams massivos**.
-   Navegador não trava, mantendo experiência fluida.
-   Backend rápido + frontend eficiente = performance de ponta a ponta.
