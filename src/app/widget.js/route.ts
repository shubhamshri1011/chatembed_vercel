import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/env";

function getWidgetSource() {
  const siteUrl = getSiteUrl().replace(/\/$/, "");

  return `(function () {
  "use strict";

  if (window.__embedEaseWidgetInitialized) {
    return;
  }
  window.__embedEaseWidgetInitialized = true;

  var script = document.currentScript;
  if (!script || !script.getAttribute("data-bot-id")) {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i--) {
      if (scripts[i].getAttribute("data-bot-id")) {
        script = scripts[i];
        break;
      }
    }
  }

  if (!script) {
    return;
  }

  var botId = script.getAttribute("data-bot-id");
  if (!botId) {
    return;
  }

  var siteUrl = ${JSON.stringify(siteUrl)};
  var apiUrl = siteUrl + "/api/public/bots/" + encodeURIComponent(botId);

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function boot(config) {
    if (document.getElementById("embedease-root-" + botId)) {
      return;
    }

    var position = config.widgetPosition === "left" ? "left" : "right";
    var primary = config.primaryColor || "#2c7bff";
    var accent = config.accentColor || "#7bdcff";
    var welcome = config.welcomeMessage || "Hi! How can I help you today?";
    var fallback = config.fallbackMessage || "Our team will follow up shortly.";
    var conversationId = null;
    var sessionKey = "embedease-session-" + botId;
    var sessionId = window.localStorage.getItem(sessionKey) || (window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(Date.now()));
    window.localStorage.setItem(sessionKey, sessionId);
    var brandLine = config.showBranding
      ? '<div class="ce-footer">Powered by EmbedEase</div>'
      : "";
    var leadBlock = config.leadCaptureEnabled
      ? '<div class="ce-chip">Lead capture enabled</div>'
      : "";
    var handoff = config.humanHandoffEmail
      ? '<div class="ce-handoff">Human handoff: ' + escapeHtml(config.humanHandoffEmail) + "</div>"
      : "";

    var style = document.createElement("style");
    style.textContent = [
      '.ce-root{position:fixed;bottom:24px;' + position + ':24px;z-index:2147483000;font-family:Inter,Segoe UI,Arial,sans-serif}',
      '.ce-root *{box-sizing:border-box}',
      '.ce-button{width:60px;height:60px;border-radius:999px;border:none;cursor:pointer;background:linear-gradient(135deg,' + primary + ',' + accent + ');box-shadow:0 20px 45px rgba(0,0,0,.24);display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px}',
      '.ce-panel{width:min(380px,calc(100vw - 32px));margin-bottom:14px;border-radius:24px;overflow:hidden;background:#081120;color:#fff;border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 70px rgba(0,0,0,.4);display:none}',
      '.ce-panel.open{display:block}',
      '.ce-header{padding:18px;background:linear-gradient(135deg,' + primary + ',' + accent + ')}',
      '.ce-title{font-size:18px;font-weight:700;margin:0}',
      '.ce-sub{margin-top:6px;font-size:12px;opacity:.9}',
      '.ce-body{padding:16px;background:linear-gradient(180deg,#0b1528 0%,#081120 100%)}',
      '.ce-message{padding:14px 16px;border-radius:18px;background:rgba(255,255,255,.06);line-height:1.65;font-size:14px}',
      '.ce-messages{max-height:280px;overflow:auto}.ce-message-user{margin-left:24px;background:rgba(44,123,255,.28)}.ce-products{display:grid;gap:8px;margin-top:10px}.ce-product{display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid rgba(255,255,255,.1);border-radius:12px;color:#fff;text-decoration:none;background:rgba(255,255,255,.05)}.ce-product span{color:#cbd5e1;font-size:12px}',
      '.ce-chip{display:inline-flex;margin-top:12px;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.08);font-size:12px}',
      '.ce-handoff{margin-top:14px;font-size:12px;color:#cbd5e1}',
      '.ce-inputWrap{margin-top:16px;display:flex;gap:10px}',
      '.ce-input{flex:1;border-radius:16px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);color:#fff;padding:12px 14px;font-size:14px;outline:none}',
      '.ce-send{border:none;border-radius:16px;padding:0 14px;background:' + primary + ';color:#fff;font-weight:700;cursor:pointer}',
      '.ce-note{margin-top:12px;font-size:12px;color:#94a3b8;line-height:1.6}',
      '.ce-footer{padding:12px 16px;border-top:1px solid rgba(255,255,255,.08);font-size:11px;color:#94a3b8;background:#07101d}',
      '@media (max-width:640px){.ce-root{left:16px !important;right:16px !important}.ce-button{margin-left:auto}}'
    ].join("");
    document.head.appendChild(style);

    var root = document.createElement("div");
    root.id = "embedease-root-" + botId;
    root.className = "ce-root";
    root.innerHTML =
      '<div class="ce-panel" id="ce-panel-' + botId + '">' +
        '<div class="ce-header">' +
          '<p class="ce-title">' + escapeHtml(config.name || "AI Assistant") + "</p>" +
          '<div class="ce-sub">Live widget preview powered by saved bot settings</div>' +
        "</div>" +
        '<div class="ce-body">' +
          '<div class="ce-messages"><div class="ce-message">' + escapeHtml(welcome) + "</div></div>" +
          leadBlock +
          handoff +
          '<div class="ce-inputWrap">' +
            '<input class="ce-input" type="text" placeholder="Ask a question..." autocomplete="off" />' +
            '<button class="ce-send" type="button">Send</button>' +
          "</div>" +
          '<div class="ce-note">' + escapeHtml(fallback) + "</div>" +
        "</div>" +
        brandLine +
      "</div>" +
      '<button class="ce-button" type="button" aria-label="Open EmbedEase chat">✦</button>';

    document.body.appendChild(root);

    var button = root.querySelector(".ce-button");
    var panel = root.querySelector(".ce-panel");
    var input = root.querySelector(".ce-input");
    var send = root.querySelector(".ce-send");
    var messages = root.querySelector(".ce-messages");
    function addMessage(text, role) {
      if (!messages) return;
      var item = document.createElement("div");
      item.className = "ce-message ce-message-" + role;
      item.textContent = text;
      messages.appendChild(item);
      messages.scrollTop = messages.scrollHeight;
    }
    function addProducts(products) {
      if (!messages || !products || !products.length) return;
      var wrap = document.createElement("div");
      wrap.className = "ce-products";
      products.forEach(function (product) {
        var card = document.createElement("a");
        card.className = "ce-product";
        card.href = product.url || "#";
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.innerHTML = '<strong>' + escapeHtml(product.name) + '</strong>' +
          (product.price != null ? '<span>' + escapeHtml(String(product.currency || "") + " " + product.price) + '</span>' : "");
        wrap.appendChild(card);
      });
      messages.appendChild(wrap);
    }
    function sendMessage() {
      if (!input || !send) return;
      var message = String(input.value || "").trim();
      if (!message || send.disabled) return;
      input.value = "";
      addMessage(message, "user");
      send.disabled = true;
      send.textContent = "...";
      fetch(siteUrl + "/api/public/bots/" + encodeURIComponent(botId) + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ message: message, conversationId: conversationId, sessionId: sessionId })
      }).then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) throw new Error(data.error || "Chat request failed");
          return data;
        });
      }).then(function (data) {
        conversationId = data.conversationId || conversationId;
        addMessage(data.message || fallback, "assistant");
        addProducts(data.products);
      }).catch(function (error) {
        addMessage(error.message || fallback, "assistant");
      }).finally(function () {
        send.disabled = false;
        send.textContent = "Send";
        input.focus();
      });
    }
    if (button && panel) {
      button.addEventListener("click", function () {
        panel.classList.toggle("open");
      });
    }
    if (send) send.addEventListener("click", sendMessage);
    if (input) input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") { event.preventDefault(); sendMessage(); }
    });
  }

  fetch(apiUrl, { headers: { "Accept": "application/json" } })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Widget config request failed");
      }
      return response.json();
    })
    .then(boot)
    .catch(function () {
      boot({
        name: "EmbedEase",
        welcomeMessage: "Hi! How can I help you today?",
        fallbackMessage: "We could not load the live bot config yet.",
        primaryColor: "#2c7bff",
        accentColor: "#7bdcff",
        humanHandoffEmail: "",
        leadCaptureEnabled: false,
        showBranding: true,
        widgetPosition: "right"
      });
    });
})();`;
}

export async function GET() {
  return new NextResponse(getWidgetSource(), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}
