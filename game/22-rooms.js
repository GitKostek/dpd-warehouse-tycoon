"use strict";
/* 2.10: комнаты при складе — по фотографиям настоящего. Сюда уходят со склада передохнуть и потратить деньги (было: выдуманный офис).
   ROOMS: hall — столовая (автоматы, столы, три двери); corr — коридор (налево кухня, прямо склад); kitchen — кухня; scan — сканеры и терминалы (улучшения);
   biuro — Норберт и Марчин за мониторами, Кацпер приходит к 04:00 (отчёт, камеры, журнал). Холст RW×RH, пол начинается на RF.
   spots: x — куда подойти, прямоугольник l,t,w,h в пикселях холста, go — комната, act — действие (roomAct). label — ключ i18n rm_*.
   RM.line = true — игрок ушёл к старой ленте («Камеры»). На планёрке, перерыве, бое и дороге домой комнаты прячутся сами. */
const RW = 360, RH = 208, RF = 152, RK = "#14151f";
const RM = { on: false, line: false, room: "hall", me: { x: 166, dir: 1, ph: 0, to: null, spot: null, t: 0 }, t: 0, last: 0, raf: 0, bg: {}, fade: 0, chatAt: 3, says: [] };
const roomCan = () => !WK && (!RM.line || brk) && !window.DPDFinal && !briefing && !outro && !rolePick && !introActive && !window.DPDTitle && !boss.active && !boss.exiting;
const roomBossWait = () => state.shiftsDone > 0 && bossOpen() && performance.now() >= boss.cooldownUntil;
const kacperHere = () => state.shiftSeconds >= 240;             // приходит к четырём утра
const canPrice = () => Math.max(5, Math.round(basePay() * 25));

/* ---- кисти ---- */
let rg = null;
const R = (x, y, w, h, q) => { rg.fillStyle = q; rg.fillRect(Math.round(x), Math.round(y), w, h); };
const RB = (x, y, w, h, q, hi, lo) => { R(x - 1, y - 1, w + 2, h + 2, RK); R(x, y, w, h, q); if (hi) R(x, y, w, 1, hi); if (lo) R(x, y + h - 2, w, 2, lo); };
const RT = (s, x, y, z, q, al = "center") => { rg.fillStyle = q; rg.font = `700 ${z}px Handjet, sans-serif`; rg.textAlign = al; rg.textBaseline = "middle"; rg.fillText(s, x, y); };
const RO = (x, y, r, q) => { for (let i = -r; i <= r; i++) { const w = Math.floor(Math.sqrt(r * r - i * i + r * 0.6)); R(x - w, y + i, w * 2 + 1, 1, q); } };
function rShell(wall = "#dedbd2", shade = "#d3cfc5") {         // стены, подвесной потолок со светом, серая плитка
  R(0, 0, RW, RF, wall); for (let x = 0; x < RW; x += 60) R(x, 28, 30, RF - 28, shade);
  R(0, 0, RW, 26, "#a9a69f"); for (let i = 0; i < 13; i++) R(i * 30 - 6, 0, 1, 26, "#8f8c86"); [8, 17].forEach(y => R(0, y, RW, 1, "#8f8c86")); R(0, 25, RW, 3, "#6d6a66"); R(0, 28, RW, 1, "#f0eee8");
  R(0, RF - 6, RW, 6, "#5d5f68"); R(0, RF - 6, RW, 1, RK); R(0, RF, RW, RH - RF, "#77736d"); R(0, RF, RW, 2, RK);
  for (let y = RF + 2, i = 0; y < RH; y += 9 + i * 2, i++) { R(0, y, RW, 1, "#635f5a"); } for (let x = -40; x < RW + 40; x += 34) for (let y = RF + 2; y < RH; y++) R(x + (x - 180) * (y - RF) * 0.006, y, 1, 1, "#635f5a");
  for (let i = 0; i < 24; i++) R((i * 71) % RW, RF + 5 + (i * 29) % 48, 7 + i % 9, 1, i % 2 ? "#84807a" : "#6d6963");
}
function rLamp(x) { R(x, 7, 44, 12, RK); R(x + 1, 8, 42, 10, "#fffbe6"); R(x + 1, 16, 42, 2, "#ffeeb8"); rg.fillStyle = "#fff6d012"; rg.beginPath(); rg.moveTo(x, 20); rg.lineTo(x + 44, 20); rg.lineTo(x + 84, RH); rg.lineTo(x - 40, RH); rg.fill(); }
function rVent(x) { RO(x, 12, 8, "#7d7a75"); for (let i = -6; i <= 6; i += 3) R(x + i, 6, 1, 13, "#4b4a48"); RO(x, 12, 2, "#c9c6bf"); }
function rDoor(x, s, col = "#d3a667") {                        // светлая дверь с иллюминатором, рядом табличка и кодовый замок
  R(x - 3, 58, 38, 94, "#3b3f4a"); R(x - 3, 58, 38, 1, RK); R(x - 4, 58, 1, 94, RK); R(x + 35, 58, 1, 94, RK); R(x, 61, 32, 91, col); R(x, 61, 2, 91, "#e6bf86"); R(x + 29, 61, 3, 91, "#b98a4e"); for (let i = 0; i < 6; i++) R(x + 5 + i * 4, 64 + (i * 13) % 20, 1, 40 + (i * 7) % 30, "#c79a5b");
  RO(x + 16, 77, 9, RK); RO(x + 16, 77, 6, "#26304a"); R(x + 12, 73, 5, 2, "#5a6a92"); R(x + 25, 112, 5, 2, "#8d93a6"); R(x + 25, 111, 2, 5, "#5f6478");
  RB(x + 9, 92, 14, 18, "#f4f5f2"); R(x + 9, 92, 14, 6, ["#d9122f", "#2f4fa8", "#2f4fa8"][s]); [101, 104, 107].forEach(y => R(x + 11, y, 10, 1, "#8d93a6"));
  RB(x + 39, 80, 11, 5, "#d9122f"); RB(x + 41, 89, 6, 8, "#22263a"); R(x + 42, 90, 4, 2, "#4fd36a"); for (let i = 0; i < 4; i++) R(x + 42 + (i % 2) * 2, 93 + (i >> 1) * 2, 1, 1, "#c9cedb");
}
function rChair(x, y, d) { R(x - 8, y - 23, 17, 4, RK); R(x - 7, y - 22, 15, 2, "#d9122f"); [-7, 6].forEach(k => R(x + k, y - 19, 2, 19, RK)); const b = d > 0 ? x - 13 : x + 9; R(b, y - 46, 5, 25, RK); R(b + 1, y - 45, 3, 20, "#d9122f"); }
function rTable(x, y, w, deco) { R(x, y - 26, w, 5, RK); R(x + 1, y - 25, w - 2, 2, "#e6c48e"); R(x + 1, y - 23, w - 2, 1, "#b98a4e"); [4, w - 8].forEach(k => { R(x + k, y - 21, 4, 21, RK); R(x + k + 1, y - 21, 2, 20, "#aab0c2"); });
  if (deco) { const c = x + (w >> 1); R(c - 13, y - 29, 27, 3, "#2a6a42"); for (let i = 0; i < 9; i++) R(c - 14 + i * 3, y - 30 - (i % 2), 2, 2, "#3c8a58"); [-8, 0, 8].forEach((k, i) => { R(c + k - 2, y - 37, 5, 8, "#f4f1e4"); R(c + k, y - 40 - (Math.sin(RM.t * 9 + i * 2) > 0 ? 1 : 0), 1, 3, "#ffb52e"); }); R(c + 3, y - 30, 3, 2, "#d9122f"); } }
function rVend(x, w, coffee) {
  R(x, 48, w, 102, RK); R(x + 1, 49, w - 2, 100, "#23262f"); const v = w - (coffee ? 0 : 11);
  if (coffee) { RB(x + 3, 53, w - 7, 24, "#e9eef4"); R(x + 3, 53, w - 7, 6, coffee === 1 ? "#d9122f" : "#e8c21d"); R(x + 7, 64, 5, 8, "#fff"); R(x + 7, 64, 5, 1, RK); R(x + 6, 63, 7, 2, "#8a5c36"); RB(x + 3, 82, w - 7, 28, "#0d0f17"); for (let i = 0; i < 5; i++) { R(x + 5, 85 + i * 3, 3, 1, "#58b4ff"); R(x + 9, 85 + i * 3, 2, 1, "#ff6a6a"); } R(x + 6, 101, 6, 8, "#2b3040"); R(x + 7, 104, 4, 5, "#fff"); RB(x + 3, 116, w - 7, 24, "#cfe3f4"); R(x + 5, 125, w - 11, 3, "#f4f8fc"); }
  else { RB(x + 3, 53, v - 5, 78, "#eef4fa"); const C = ["#d9122f", "#2f7fd6", "#f7c01d", "#2f9a55", "#f47b20", "#c9cedb", "#7a3f9a"]; for (let r = 0; r < 6; r++) { R(x + 3, 65 + r * 13, v - 5, 1, "#8d93a6"); for (let i = 0; i < 5; i++) { const q = C[(i * 3 + r * 2 + x) % 7]; r < 3 ? (R(x + 5 + i * 5, 57 + r * 13, 4, 7, q), R(x + 5 + i * 5, 57 + r * 13, 4, 1, "#ffffff90")) : (R(x + 5 + i * 5, 56 + r * 13, 3, 9, q), R(x + 5 + i * 5, 56 + r * 13, 3, 1, "#dfe3ea")); } }
    RB(x + v + 1, 58, 7, 9, "#e8c21d"); R(x + v + 2, 60, 5, 3, "#2f5a38"); R(x + v + 2, 72, 5, 3, "#58b4ff"); for (let i = 0; i < 9; i++) R(x + v + 2 + (i % 3) * 2, 84 + (i / 3 | 0) * 3, 1, 1, "#f4f5f2"); RB(x + 5, 136, v - 9, 10, "#c9d2dc"); R(x + 7, 141, v - 13, 3, "#14151f"); }
}
function rWater(x, y) { R(x - 7, y - 20, 15, 20, RK); R(x - 6, y - 19, 13, 18, "#4a90cf"); R(x - 6, y - 19, 3, 18, "#9cd0f2"); R(x + 3, y - 15, 2, 12, "#2f6fae"); [14, 8].forEach(k => R(x - 6, y - k, 13, 1, "#2f6fae")); R(x - 3, y - 24, 7, 5, RK); R(x - 2, y - 24, 5, 4, "#dfeaf6"); }

/* ---- комнаты: неподвижное ---- */
const ROOM_BG = {
  hall(c) {
    rShell(); [30, 142, 262].forEach(rLamp); rVent(104); rVent(232);
    // автоматы под одной вывеской
    R(2, 32, 128, 120, RK); R(3, 33, 126, 118, "#1b1e28"); RB(6, 35, 78, 10, "#f2f7fc"); RT("PRZEKĄSKI", 45, 41, 11, "#2b3040"); RB(90, 35, 36, 10, "#f2f7fc"); RT("KAWA", 108, 41, 11, "#2b3040"); rVend(5, 39); rVend(45, 39); R(86, 47, 2, 103, "#e8f6ff"); rVend(90, 18, 1); rVend(109, 18, 2); rg.fillStyle = "#bfe4ff14"; rg.fillRect(0, 30, 140, 178);
    // урна, часы, двери
    R(133, 122, 15, 28, RK); R(134, 124, 13, 25, "#6f7488"); R(132, 119, 17, 5, RK); R(133, 120, 15, 3, "#8d93a6"); rDoor(154, 0); rDoor(214, 1); rDoor(322, 2);
    // доска и батарея
    RB(270, 72, 46, 34, "#e9ebee"); R(270, 72, 46, 1, "#fff"); RB(274, 126, 40, 18, "#eceef0"); for (let i = 0; i < 10; i++) R(276 + i * 4, 127, 1, 16, "#b9bdc6");
    // приказы о повышении на стене
    if (state.fin.done) { RB(132, 82, 18, 13, "#e2a78c"); R(132, 89, 18, 6, "#e8eef8"); for (let i = 0; i < 6; i++) R(134 + i * 3, 87 - i % 2, 2, 5, i === 3 ? "#d9122f" : "#f47b20"); }
    for (let i = 0; i < c; i++) { const x = 270 + i * 9; RB(x, 111, 6, 8, "#f4f5f2"); R(x, 111, 6, 2, "#d9122f"); R(x + 3, 116, 2, 1, "#2f9a55"); }
  },
  corr() {
    rShell("#dcd9d0", "#d1cdc3"); [40, 160].forEach(rLamp); rDoor(46, 0);
      // план эвакуации, огнетушитель, перчатки
    RB(116, 74, 26, 20, "#f4f5f2"); R(116, 74, 26, 4, "#2f9a55"); R(119, 81, 12, 10, "#c9cedb"); R(133, 81, 6, 6, "#c9cedb"); R(124, 86, 12, 1, "#2f9a55"); RB(152, 70, 9, 9, "#d9122f"); RT("!", 157, 75, 9, "#fff"); R(152, 100, 10, 28, RK); R(153, 102, 8, 25, "#d9122f"); R(155, 97, 4, 4, RK); R(154, 110, 6, 8, "#f4f5f2");
    RB(176, 118, 34, 32, "#b9834c"); R(191, 118, 4, 32, "#e0bd86"); RB(181, 104, 24, 13, "#a9743f"); R(191, 104, 4, 13, "#e0bd86");
    // проём на склад
    R(236, 34, 118, 118, RK); for (let y = 36; y < 150; y += 12) { R(238, y, 6, 6, "#f7c01d"); R(346, y, 6, 6, "#f7c01d"); } R(246, 40, 98, 112, "#535870"); for (let y = 40; y < 120; y += 12) for (let x = 246 + (y / 12 & 1) * 12; x < 344; x += 24) R(x, y, 1, 12, "#4c5169"); R(246, 54, 98, 6, "#c42f2a"); R(268, 60, 5, 66, "#6f7488"); R(322, 60, 5, 66, "#6f7488"); R(246, 124, 98, 28, "#74778a"); R(246, 124, 98, 1, RK); R(246, 138, 98, 2, "#d9a915");
    [["#d9122f", 252], ["#2f7fd6", 292]].forEach(([q, x]) => { R(x, 84, 30, 42, RK); R(x + 1, 90, 28, 34, "#3a1c22"); for (let i = 0; i < 6; i++) R(x + 3 + (i % 3) * 8, 114 - (i / 3 | 0) * 9, 7, 8, i % 2 ? "#b9834c" : "#a9743f"); for (let i = 0; i < 5; i++) R(x + 1 + i * 7, 90, 1, 34, q); R(x + 1, 85, 28, 6, "#f4f5f2"); });
  },
  kitchen() {
    rShell("#d5d8e0", "#cbced7"); [70, 230].forEach(rLamp);
    // верхние шкафы, плитка, столешница, нижние шкафы
    R(8, 84, 252, 34, "#e9ebec"); for (let x = 8; x < 260; x += 20) R(x, 84, 1, 34, "#9a9ea6"); R(8, 100, 252, 1, "#9a9ea6"); R(6, 32, 256, 53, RK); for (let i = 0; i < 7; i++) { const x = 7 + i * 36.4 | 0; R(x, 33, 35, 51, "#dcb878"); R(x, 33, 35, 1, "#efd29a"); for (let k = 0; k < 5; k++) R(x + 5 + k * 6, 36 + (k * 11) % 14, 1, 24, "#cfa865"); R(x + (i % 2 ? 4 : 29), 64, 2, 14, "#8d93a6"); R(x + (i % 2 ? 4 : 29), 64, 1, 14, "#e3e6ec"); }
    R(6, 116, 256, 6, RK); R(7, 117, 254, 4, "#9a98a0"); R(7, 117, 254, 1, "#bdbbc2"); R(6, 122, 256, 30, RK); for (let i = 0; i < 6; i++) { const x = 7 + i * 42.5 | 0; if (i === 1) [0, 1, 2].forEach(k => { R(x, 122 + k * 9, 41, 8, "#dcb878"); R(x + 13, 125 + k * 9, 14, 1, "#8d93a6"); }); else { R(x, 122, 41, 27, "#dcb878"); R(x + 34, 125, 2, 12, "#8d93a6"); } }
    // объявления
    RB(44, 40, 24, 32, "#f8f8f6"); RO(56, 51, 8, "#d9122f"); RO(56, 51, 6, "#f8f8f6"); R(52, 48, 8, 7, RK); R(54, 46, 4, 2, RK); for (let i = -5; i <= 5; i++) R(56 + i, 51 + i, 2, 1, "#d9122f"); R(46, 62, 20, 8, "#d9122f"); RT("ZAKAZ", 56, 67, 8, "#fff"); RB(196, 48, 24, 16, "#f8f8f6"); RT("SPRZĄTAĆ", 208, 53, 6, RK); RT(":)", 208, 60, 8, RK); RB(190, 90, 18, 14, "#f8f8f6"); [93, 96, 99].forEach(y => R(193, y, 12, 1, "#6d7079"));
    // микроволновка, банка, раковина с посудой
    RB(16, 98, 40, 18, "#f4f5f2"); RB(20, 101, 24, 12, "#8d93a6"); for (let i = 0; i < 11; i++) R(21 + i * 2, 102, 1, 10, "#6d7284"); RO(50, 103, 2, "#c9cedb"); RO(50, 111, 2, "#c9cedb"); R(166, 107, 6, 9, "#cfe0ea"); R(166, 106, 6, 2, "#8d93a6"); RB(182, 108, 16, 8, "#f4f5f2"); [184, 187, 190, 193].forEach((x, i) => R(x, 101 + i % 2 * 2, 1, 8, "#5f6478")); R(214, 115, 34, 4, RK); R(216, 116, 30, 3, "#5f6478"); R(229, 101, 3, 14, "#aab0c2"); R(229, 101, 12, 3, "#aab0c2"); R(204, 103, 6, 13, "#f4f5f2"); R(205, 100, 4, 4, "#f7c01d");
  },
  scan() {
    rShell("#d8dad8", "#cdd0ce"); [60, 220].forEach(rLamp);
    // стеллаж: сканеры и терминалы на зарядке
    R(40, 40, 216, 112, RK); R(42, 42, 212, 110, "#4b4f63"); [44, 80].forEach((y, k) => { R(44, y, 208, 32, "#262a3a"); R(44, y + 28, 208, 4, "#8d93a6"); for (let i = 0; i < 13; i++) { const x = 48 + i * 15.8 | 0; if (k === 0) { R(x, y + 16, 11, 12, RK); R(x + 1, y + 17, 9, 10, "#363b4e"); R(x + 1, y + 6, 9, 8, RK); R(x + 2, y + 7, 7, 6, "#f7c01d"); R(x + 4, y + 13, 4, 8, "#23262f"); R(x + 2, y + 9, 2, 3, "#ff3b52"); } else { R(x, y + 20, 11, 8, RK); R(x + 1, y + 21, 9, 6, "#363b4e"); R(x + 1, y + 4, 9, 19, RK); R(x + 2, y + 5, 7, 16, "#23262f"); R(x + 3, y + 7, 5, 9, "#58b4ff"); R(x + 4, y + 9, 3, 1, "#fff"); R(x + 4, y + 12, 3, 1, "#fff"); } } });
    R(44, 116, 208, 34, "#363b4e"); for (let i = 0; i < 4; i++) { RB(48 + i * 51, 120, 46, 26, "#565c72", "#6f7488"); R(64 + i * 51, 132, 14, 2, "#22263a"); }
    // стол выдачи, журнал, инструкция
    RB(282, 58, 40, 30, "#f4f5f2"); R(282, 58, 40, 6, "#2f4fa8"); for (let i = 0; i < 6; i++) R(286, 68 + i * 3, 20 + (i * 7) % 12, 1, "#8d93a6"); R(274, 118, 60, 5, RK); R(275, 119, 58, 2, "#e6c48e"); [278, 326].forEach(x => { R(x, 123, 4, 29, RK); R(x + 1, 123, 2, 28, "#aab0c2"); }); RB(284, 112, 18, 6, "#f4f5f2"); R(293, 112, 1, 6, "#8d93a6"); RB(310, 106, 10, 12, "#f7c01d");
  },
  biuro() {
    rShell("#d9d7d0", "#cecbc3"); [40, 170, 290].forEach(rLamp);
    // окно на склад с жалюзи, шкафы с папками
    RB(120, 44, 112, 42, "#535870"); R(120, 70, 112, 16, "#74778a"); R(120, 52, 112, 4, "#c42f2a"); [140, 178, 210].forEach(x => { R(x, 62, 12, 14, RK); R(x + 1, 63, 10, 12, "#d9122f"); }); for (let y = 44; y < 60; y += 4) R(120, y, 112, 2, "#e3e1da"); R(175, 44, 2, 42, "#3b3f4a");
    [[14, 0], [312, 1]].forEach(([x, k]) => { R(x - 1, 52, 38, 100, RK); R(x, 53, 36, 98, "#8d93a6"); [56, 80, 104].forEach((y, j) => { R(x + 2, y, 32, 20, "#22263a"); for (let i = 0; i < 6; i++) { const q = ["#d9122f", "#2f7fd6", "#22262f", "#2f9a55", "#f4f5f2"][(i * 2 + j + k) % 5]; R(x + 3 + i * 5, y + 3 + (i + j) % 2, 4, 17 - (i + j) % 2, q); R(x + 4 + i * 5, y + 8, 2, 4, "#fff"); } }); R(x + 2, 128, 32, 21, "#6f7488"); R(x + 16, 128, 1, 21, RK); R(x + 12, 137, 2, 4, RK); R(x + 20, 137, 2, 4, RK); });
    RB(248, 46, 44, 34, "#f8f8f6"); RT("GRAFIK", 270, 51, 9, "#d9122f"); for (let i = 0; i < 24; i++) R(251 + (i % 8) * 5, 57 + (i / 8 | 0) * 7, 4, 5, ["#ffd9a8", "#cfe0ea", "#d6efd9"][(i * 5) % 3]);
  }
};
/* ---- живое ---- */
const rMan = (l, p, x, y, d, m, it) => { if (p !== "sit" && p !== "drive") R(x - 12, y - 1, 24, 3, "#0c0e1a55"); const f = wkFrame(l, p, m || "", it || null); if (d < 0) { rg.save(); rg.translate(Math.round(x), 0); rg.scale(-1, 1); rg.drawImage(f, -FT_CX, Math.round(y - FT_FLOOR)); rg.restore(); } else rg.drawImage(f, Math.round(x) - FT_CX, Math.round(y - FT_FLOOR)); };
const rSit = (l, x, y, d, m, it) => { rChair(x, y, d); rMan(l, it === "type" ? "drive" : it ? "sitmug" : "sit", x, y + 3, d, m, it && it !== "type" ? { near: it } : null); };
Object.assign(WKP, { sitmug: ftP({ ln: 4, hd: 2, fa: 44, fe: 92, ba: 30, be: 40, fl: 84, fk: 82, bl: 78, bk: 80 }) });
const ROOM_LIVE = {
  hall(t0, c) {
    // часы, телевизор: склад в прямом эфире, доска: цели
    RO(141, 66, 7, RK); RO(141, 66, 5, "#f4f5f2"); const h = state.shiftSeconds / 60; [[h / 12, 3], [h % 1, 4]].forEach(([a, l]) => { for (let i = 0; i <= l; i++) R(141 + Math.sin(a * 6.283) * i, 66 - Math.cos(a * 6.283) * i, 1, 1, RK); });
    R(268, 34, 50, 32, RK); R(270, 36, 46, 27, "#1b2a44"); R(270, 53, 46, 10, "#4b5270"); R(270, 40, 46, 2, "#c42f2a"); for (let i = 0; i < 4; i++) { const x = 270 + ((t0 * 9 + i * 13) % 42); R(x, 49, 4, 4, "#c08a50"); } R(276 + (Math.sin(t0) * 6 | 0), 45, 3, 9, "#f47b20"); R(272, 37, 7, 4, Math.sin(t0 * 4) > 0 ? "#ff3b52" : "#7a1a28");
    const nx = CAREER[state.career + 1]; if (nx) nx.need.forEach((n, i) => { const v = Math.min(1, n[1]() / n[2]), y = 82 + i * 6; R(275, y, 36, 4, "#15161b28"); R(275, y, Math.round(36 * v), 4, v >= 1 ? "#2f9a55" : "#f47b20"); }); RT(nx ? "PLAN" : "TOP 1", 293, 77, 9, RK); if (!nx) RO(293, 92, 6, "#ffd23a");
    if (wkeFest()) { const x = 200, T = (y, w, n) => { for (let i = 0; i < n; i++) { const k = 2 + Math.round((w - 2) * (Math.floor(i / 3) * 3 + 3) / n); R(x - k - 1, y + i, k * 2 + 2, 1, "#0f1a16"); R(x - k, y + i, k, 1, "#2f8a50"); R(x, y + i, k, 1, "#226b3d"); } }; R(x - 2, 144, 5, 7, "#4a3420"); T(118, 12, 26); T(104, 9, 20); T(92, 6, 16); R(x - 1, 87, 3, 5, "#ffd23a"); for (let i = 0; i < 9; i++) R(x - 8 + (i * 7) % 16, 102 + i * 4.6, 2, 2, (Math.floor(t0 * 2) + i) % 3 ? ["#ff3b52", "#ffd23a", "#58b4ff"][i % 3] : "#fff6d0"); RB(x + 5, 143, 9, 7, "#d9122f"); R(x + 9, 143, 2, 7, "#ffd23a"); }
    if (roomBossWait()) R(322, 150, 32, 2, Math.sin(t0 * 5) > 0 ? "#ff3b52" : "#7a1a28");
    void c;
  },
  corr() { rMan(FR_MARCEL, "stand", marcelX(), 158, 1, "", null); },
  kitchen(t0) { const on = Math.floor(t0 / 5) % 3 === 0; if (on) { R(21, 102, 23, 10, "#ffe9a0"); R(29 + (Math.sin(t0 * 2) * 2 | 0), 106, 7, 4, "#a86a3a"); } R(47, 106, 6, 1, on ? "#4fd36a" : "#5f6478"); R(231, 105, 1, 10, Math.sin(t0 * 0.9) > 0.4 ? "#9cd0f2" : "#aab0c2"); },
  scan(t0) { for (let i = 0; i < 26; i++) { const x = (48 + (i % 13) * 15.8 | 0) + 8, y = i < 13 ? 70 : 106; R(x, y, 2, 2, (i * 7 + Math.floor(t0 * 1.5)) % 9 ? "#4fd36a" : "#ffb52e"); } },
  biuro() { /* люди рисуются в ROOM_FRONT */ }
};
/* ---- перед игроком и за ним: столы и люди ---- */
const roomPals = () => BR.slice().sort((a, b) => frHere(FR_BR[b]) - frHere(FR_BR[a]) || state.crew[b].t - state.crew[a].t);
const marcelX = () => (state.shiftsDone % 5 === 4 ? 222 : 98);     // раз в пять смен Марсель стоит в другом месте
const roomSeats = r => { const p = roomPals().map(frSlot); return r === "hall" ? (brk ? frHall() : [p[0], p[1]]) : [p[2], p[3], frKitchen()]; };
let marcelN = 0;
function roomMarcel() { RM.me.t = RM.t; const q = t("fr_marcel").split("|"); toast(q[marcelN++ % q.length]); sfx("tick"); }
const ROOM_MID = {                                            // дальше игрока
  biuro(t0) {
    const desk = (x, l, who) => { rSit(l, x, 168, who === 0 ? 1 : -1, "", "type"); };
    desk(104, FT_LOOK.norbid, 0); desk(262, FT_LOOK.marcin, 1);
    R(118, 130, 130, 5, RK); R(119, 131, 128, 3, "#e6c48e"); [122, 180, 240].forEach(x => { R(x, 135, 4, 30, RK); R(x + 1, 135, 2, 29, "#aab0c2"); });
    [124, 150, 188, 214].forEach((x, i) => { R(x + 10, 124, 5, 7, RK); R(x, 104, 25, 20, RK); R(x + 1, 105, 23, 17, "#17304a"); if (i % 2) [6, 10, 8, 13, 11].forEach((h, k) => R(x + 3 + k * 4, 121 - h, 3, h, k > 2 ? "#4fd36a" : "#58b4ff")); else { R(x + 1, 116, 23, 6, "#2c3a55"); R(x + 2 + ((t0 * 6 + i * 5) % 19), 113, 3, 3, "#c08a50"); R(x + 12, 109, 2, 8, "#f47b20"); R(x + 20, 106, 2, 2, Math.sin(t0 * 4 + i) > 0 ? "#ff3b52" : "#7a1a28"); } });
    if (kacperHere()) rMan(FT_LOOK.kacper, Math.sin(t0 * 0.6) > 0 ? "clip" : "clip2", 298, 178, -1, "", { near: "tab" });
  },
  kitchen(t0) { rMan(frKitchen(), Math.sin(t0 * 1.6) > 0 ? "scan" : "stand", 222, 160, 1, "", null); }
};
const ROOM_FRONT = {
  hall(t0) { const p = roomSeats("hall"); rSit(p[0], 222, 198, 1, "happy", Math.sin(t0 * 0.8) > 0 ? "mug" : null); rSit(p[1], 298, 198, -1, "", Math.sin(t0 * 0.7 + 2) > 0.3 ? "mug" : null); rTable(230, 200, 60, wkeFest()); [234, 239].forEach((x, i) => { R(x, 165, 4, 9, RK); R(x + 1, 166, 2, 8, i ? "#f47b20" : "#2f7fd6"); }); },
  kitchen(t0) { const p = roomPals(); [340, 324, 350, 332].forEach((x, i) => rWater(x, 160 + (i >> 1) * 14)); rWater(20, 178); rWater(36, 184); rSit(frSlot(p[2]), 122, 198, 1, "", "mug"); rSit(frSlot(p[3]), 254, 198, -1, "happy", Math.sin(t0) > 0 ? "phone" : null); if (!(brk && RM.me.to === null && Math.abs(RM.me.x - 166) < 3)) { rChair(166, 184, 1); rChair(210, 184, -1); } rTable(130, 200, 116); R(160, 171, 12, 3, "#f4f5f2"); R(163, 169, 6, 2, "#c08a50"); R(200, 167, 5, 7, "#d9122f"); }
};
const ROOMS = {
  hall: { enter: 166, spots: [
    { id: "vend", x: 64, r: [4, 34, 124, 116], act: "vend" }, { id: "corr", x: 170, r: [152, 60, 36, 92], go: "corr" }, { id: "scan", x: 230, r: [212, 60, 36, 92], go: "scan", b: "upg" },
    { id: "gift", x: 200, r: [188, 88, 24, 62], act: "gift", when: () => brk && wkeFest() && !state.giftDone },
    { id: "goals", x: 286, r: [268, 34, 50, 74], act: "goals", b: "goals" }, { id: "biuro", x: 336, r: [320, 60, 36, 92], go: "biuro", b: "boss" }] },
  corr: { enter: 190, back: "hall", from: { hall: 24, kitchen: 62 }, spots: [{ id: "back", x: 14, r: [0, 60, 26, 92], go: "hall" }, { id: "kitchen", x: 62, r: [44, 60, 36, 92], go: "kitchen" }, { id: "marcel", get x() { return marcelX() + (marcelX() > 150 ? -26 : 26); }, get r() { return [marcelX() - 16, 66, 32, 92]; }, act: "marcel" }, { id: "hall", x: 294, r: [238, 36, 114, 116], act: "hall" }] },
  kitchen: { enter: 284, back: "corr", spots: [{ id: "bun", x: 48, r: [14, 94, 46, 26], act: "bun", when: () => !state.bunBuff }, { id: "crew", x: 188, r: [104, 128, 168, 66], act: "crew", b: "crew" }, { id: "back", x: 292, r: [272, 60, 36, 92], go: "corr" }] },
  scan: { enter: 268, back: "hall", spots: [{ id: "upg", x: 150, r: [42, 42, 212, 74], act: "upg", b: "upg" }, { id: "back", x: 346, r: [334, 60, 26, 92], go: "hall" }] },
  biuro: { enter: 66, back: "hall", spots: [{ id: "back", x: 66, r: [52, 60, 36, 92], go: "hall" }, { id: "boss", x: 92, r: [92, 90, 30, 74], act: "boss", b: "boss" }, { id: "cam", x: 186, r: [124, 92, 116, 40], act: "cam" }, { id: "log", x: 330, r: [312, 52, 38, 98], act: "log" }] }
};
const rBackDoor = { kitchen: 274, biuro: 54 };

function roomDraw() {
  const cv = $("rmCv"), key = `${RM.room}|${state.career}`; rg = cv.getContext("2d");
  if (!RM.bg[key]) { const c = document.createElement("canvas"); c.width = RW; c.height = RH; rg = c.getContext("2d"); ROOM_BG[RM.room](state.career); if (rBackDoor[RM.room]) rDoor(rBackDoor[RM.room], 1); if (RM.room === "corr") { R(0, 58, 24, 94, "#3b3f4a"); R(0, 61, 21, 91, "#d3a667"); RO(8, 77, 9, RK); RO(8, 77, 6, "#26304a"); R(24, 58, 1, 94, RK); } if (RM.room === "scan") { R(336, 58, 24, 94, "#3b3f4a"); R(339, 61, 21, 91, "#d3a667"); RO(352, 77, 9, RK); RO(352, 77, 6, "#26304a"); R(335, 58, 1, 94, RK); } const s = rg.createLinearGradient(0, 0, 0, RH); s.addColorStop(0, "#0b0d1826"); s.addColorStop(0.5, "#0b0d1808"); s.addColorStop(1, "#0b0d1844"); rg.fillStyle = s; rg.fillRect(0, 0, RW, RH); RM.bg = { [key]: c }; rg = cv.getContext("2d"); }
  rg.setTransform(1, 0, 0, 1, 0, 0); rg.drawImage(RM.bg[key], 0, 0); const t0 = RM.t, m = RM.me; ROOM_LIVE[RM.room](t0, state.career); if (ROOM_MID[RM.room]) ROOM_MID[RM.room](t0);
  const seat = brk && RM.room === "kitchen" && m.to === null && Math.abs(m.x - 166) < 3;
  const i = Math.floor(m.ph) % 8, idle = t0 - m.t > 8, drink = RM.gulp > t0; if (seat) { rSit(FT_LOOK.player, 166, 190, 1, "happy", Math.sin(t0 * 0.9) > 0 ? "mug" : null); if (Math.abs(m.x - 210) > 30) rSit(frSlot(roomPals()[0]), 210, 190, -1, "", Math.sin(t0 * 0.7) > 0.2 ? "phone" : null); } else rMan(FT_LOOK.player, m.to !== null ? "r" + i : drink ? "drink" : idle ? "phone" : Math.sin(t0 * 2.4) > 0 ? "stand" : "stand2", m.x, 180, m.dir, "", drink ? { near: "mug" } : m.to === null && idle ? { near: "phone" } : null);
  if (ROOM_FRONT[RM.room]) ROOM_FRONT[RM.room](t0);
  if (RM.fade > 0) { rg.fillStyle = "#0b0d18"; const w = Math.ceil(RW / 2 * Math.min(1, RM.fade)); rg.fillRect(0, 0, w, RH); rg.fillRect(RW - w, 0, w, RH); }
}
function roomLoop(now) {
  if (!RM.on) return; RM.raf = requestAnimationFrame(roomLoop); const dt = clamp((now - RM.last) / 1000, 0, 0.05); RM.last = now; if (document.hidden || !$("room").offsetParent) return; RM.t += dt; roomChat(dt); if (RM.fade > 0) RM.fade -= dt * 5;
  const m = RM.me; if (m.to !== null) { const d = m.to - m.x; if (Math.abs(d) < 5) { m.to = null; m.t = RM.t; const s = m.spot; m.spot = null; roomUse(s); return; } m.dir = d > 0 ? 1 : -1; m.x += m.dir * 260 * dt; m.ph += 260 * dt * 0.1; }
  roomDraw();
}
function roomEnter(id) { const was = RM.room, q = ROOMS[id]; RM.room = id; const d = q.spots.find(s => s.go === was); RM.me.x = d ? d.x : q.enter; RM.me.dir = RM.me.x > RW / 2 ? -1 : 1; RM.me.t = RM.t; RM.me.to = null; RM.fade = 1; sfx("door"); roomSpots(); roomUi(); roomDraw(); }
function roomUse(s) { if (s.go) roomEnter(s.go); else roomAct(s.act); }
function roomAct(id) {
  if (id === "hall") { if (brk) endBreak(true); else wkStart(); } else if (id === "bun") roomBun(); else if (id === "gift") roomGift(); else if (id === "cam") { RM.line = true; roomSync(); } else if (id === "marcel") roomMarcel(); else if (id === "vend") roomVend();
  else if (id === "crew") { $("glCrew").open = true; roomTab("goals"); setTimeout(() => $("glCrew").scrollIntoView({ block: "start" }), 60); } else if (id) roomTab(id);
}
function roomTab(id) { if (mobileTabs()) setTab(id); else document.querySelector(`[data-tab-btn="${id}"]`)?.click(); }
function roomVend() {                                         // банка из автомата: до конца смены устаёшь вдвое медленнее
  const p = canPrice(); if (state.energyBuff) { toast(t("rm_vend_had")); return; } if (state.money < p) { toast(t("rm_vend_no", { m: money(p) })); sfx("block"); return; }
  state.money -= p; state.energyBuff = true; RM.gulp = RM.t + 2.2; save(false); RM.me.t = RM.t; sfx("buy"); toast(t("rm_vend_ok", { m: money(p) })); requestRender(); roomUi();
}
const bunPrice = () => (frHere("vit") ? 0 : VEND.bun.price);   // Виталик хлеб не ест и отдаёт булку
function roomBun() {                                          // булочка из микроволновки: комбо держится дольше
  const p = bunPrice(); if (state.bunBuff) return; if (state.money < p) { toast(t("rm_vend_no", { m: money(p) })); sfx("block"); return; }
  state.money -= p; state.bunBuff = true; sfx("buy"); toast(p ? t("rm_bun_ok", { m: money(p) }) : t("fr_bun")); save(false); requestRender(); roomSpots(); roomUi();
}
function roomGift() {                                         // подарок под ёлкой, раз за смену, на перерыве
  if (!brk || state.giftDone) return; state.giftDone = true; const g = pick(t("gift_items").split("|")), m = Math.round(taskReward() * 0.6); earn(m); addXP(20); toast(t("gift_toast", { g, m: money(m) })); log(t("gift_toast", { g, m: money(m) }), "DONE"); sfx("achieve"); save(false); requestRender(); roomSpots();
}
function roomBreak() { RM.room = "kitchen"; RM.fade = 1; Object.assign(RM.me, { x: 166, dir: 1, to: null, spot: null, t: RM.t }); RM.chatAt = 1.5; roomSpots(); roomSync(); if (RM.on) { roomUi(); roomDraw(); } }
function roomSay(x, y, txt) { const e = document.createElement("span"); e.className = "rm-say"; e.textContent = txt; e.style.left = `${clamp(x / RW * 100, 24, 76)}%`; e.style.top = `${y / RH * 100}%`; $("rmBox").appendChild(e); setTimeout(() => e.remove(), 3400); }
const ROOM_TALK = { hall: [[222, 104], [298, 104]], kitchen: [[122, 104], [254, 104], [222, 66]], biuro: [[104, 76], [262, 76]] };
function roomChat(dt) {                                       // болтовня за столом и в бюро
  RM.chatAt -= dt; const q = ROOM_TALK[RM.room]; if (RM.chatAt > 0 || !q) return; RM.chatAt = brk ? rand(3.6, 5) : rand(7, 12); if ($("rmBox").querySelector(".rm-say")) return;
  if (RM.room !== "biuro" && frRoomDuo(RM.room, q)) return;
  const i = Math.floor(Math.random() * q.length), [x, y] = q[i], who = RM.room === "biuro" ? null : roomSeats(RM.room)[i]; roomSay(x, y, fillName((who && frSay(who, "chat")) || pick(t(RM.room === "biuro" ? "rm_boss_chat" : "k_chat").split("|"))));
}
function roomGo(i) {
  const s = ROOMS[RM.room].spots[i], m = RM.me; if (!s) return; if (m.spot === s || reduceMotion || Math.abs(m.x - s.x) < 5) { m.to = null; m.spot = null; m.x = s.x; roomUse(s); return; }
  m.spot = s; m.to = s.x; sfx("tick");
}
function roomSize() { const b = $("rmBox"), dpr = window.devicePixelRatio || 1, w = b.parentElement.clientWidth, h = mobileTabs() ? 1e4 : Math.max(260, window.innerHeight - 290), q = Math.min(w / RW, h / RH), k = mobileTabs() ? q : Math.max(1, Math.floor(q * dpr * 2) / dpr / 2); b.style.width = `${RW * k}px`; b.style.height = `${RH * k}px`; }
function roomSpots() {
  const box = $("rmBox"); box.querySelectorAll(".rm-spot").forEach(e => e.remove());
  ROOMS[RM.room].spots.forEach((s, i) => { if (s.when && !s.when()) return; const b = document.createElement("button"), [l, tp, w, h] = s.r; b.type = "button"; b.className = "rm-spot"; b.dataset.i = i; b.dataset.spot = s.id; b.style.cssText = `left:${l / RW * 100}%;top:${tp / RH * 100}%;width:${w / RW * 100}%;height:${h / RH * 100}%`; b.innerHTML = "<span><b></b><i hidden></i></span>"; box.appendChild(b); });
}
function roomUi() {                                          // подписи, значки и две карточки под комнатой
  const S = (k, v) => { const e = $("room").querySelector(k); if (e && e.textContent !== v) e.textContent = v; };
  const up = $("tabUpgBadge"), nU = up && !up.hidden ? up.textContent : "", B = { upg: nU, goals: careerReady() || (state.career >= 3 && !careerOrder()) ? "!" : "", boss: roomBossWait() ? "!" : "", crew: brCanTrain() ? "!" : "" };
  ROOMS[RM.room].spots.forEach((s, n) => { S(`[data-i="${n}"] b`, s.id === "boss" ? t("rm_report") : s.id === "bun" ? `${t("rm_bun")} ${bunPrice() ? money(bunPrice()) : ""}`.trim() : s.id === "vend" ? (state.energyBuff ? t("rm_vend") : `${t("rm_vend")} ${money(canPrice())}`) : t("rm_" + s.id)); const i = $("room").querySelector(`[data-i="${n}"] i`), v = s.b ? B[s.b] : ""; if (i) { i.hidden = !v; if (v) i.textContent = v; } });
  S(".rm-title", `${t("rm_t_" + RM.room)} · ${rank()}`);
  const e = eqNext(); S(".rm-buy small", t(e ? "rm_next" : "rm_all")); S(".rm-buy b", e ? (window.I18N && I18N.lang === "pl" ? e.name[1] : e.name[0]) : t("rm_upg")); S(".rm-buy em", e ? money(e.cost) : ""); $("room").querySelector(".rm-buy s").style.width = `${e ? Math.min(100, state.money / e.cost * 100) : 100}%`; $("room").querySelector(".rm-buy").classList.toggle("ok", !!e && state.money >= e.cost);
  const c = CAREER[state.career + 1], q = c && c.need.find(z => z[1]() < z[2]); const f = finCan(), rb = $("room").querySelector(".rm-break"); rb.hidden = !brk; if (brk) { S(".rm-break b", t("break_left", { n: breakLeft() })); S(".rm-break small", t("break_hint")); rb.querySelector("s").style.width = `${clamp((state.shiftSeconds - BREAK_AT) / BREAK_LEN * 100, 0, 100)}%`; }
  const wl = t(brk ? "break_skip" : "gl_go"); S(".rm-walk", wl); if ($("goWalk").textContent !== wl) $("goWalk").textContent = wl;
  S(".rm-goal small", !c ? t(f ? "fin_small" : state.fin.done ? "fin_again_s" : "cr_now") : c ? t("cr_next", { r: t("career_" + (state.career + 1)) }) : t("cr_now")); S(".rm-goal b", !c ? (f ? t(state.fin.on ? "fin_cont" : "fin_btn") : state.fin.done ? t("fin_again") : rank()) : careerReady() ? t("cr_up") : q ? t("cr_n_" + q[0]) : t("cr_wait")); S(".rm-goal em", q && !careerReady() ? `${fmt(Math.floor(q[1]()))} / ${fmt(q[2])}` : ""); const d = c ? c.need.reduce((a, z) => a + Math.min(1, z[1]() / z[2]), 0) / c.need.length : 1; $("room").querySelector(".rm-goal s").style.width = `${d * 100}%`; $("room").querySelector(".rm-goal").classList.toggle("ok", careerReady() || f);
}
function roomSync() {
  const on = roomCan(); document.body.classList.toggle("line-on", RM.line && !WK);
  if (on === RM.on) return; RM.on = on; document.body.classList.toggle("room-on", on); $("room").hidden = !on;
  if (on) { careerLook(); RM.last = performance.now(); RM.me.t = RM.t; roomSize(); roomUi(); roomDraw(); RM.raf = requestAnimationFrame(roomLoop); } else { cancelAnimationFrame(RM.raf); RM.me.to = null; RM.me.spot = null; window.dispatchEvent(new Event("resize")); }
}
(() => {
  $("room").innerHTML = `<h2 class="rm-title"></h2><div class="rm-wrap"><div id="rmBox"><canvas id="rmCv" width="${RW}" height="${RH}"></canvas></div></div>
    <div class="rm-break" hidden><b></b><small></small><u><s></s></u></div><div class="rm-cards"><button type="button" class="rm-buy" data-go="upg"><small></small><b></b><em></em><u><s></s></u></button><button type="button" class="rm-goal" data-go="goals"><small></small><b></b><em></em><u><s></s></u></button><button type="button" class="rm-walk" data-go="hall" data-i18n="gl_go">${escapeHtml(t("gl_go"))}</button></div>`;
  roomSpots();
  $("room").addEventListener("click", e => { const s = e.target.closest("[data-i]"), q = e.target.closest("[data-go]"); if (s) roomGo(+s.dataset.i); else if (q) { if (q.dataset.go === "goals" && finCan()) finalStart(); else if (q.dataset.go === "goals" && state.fin.done) finalEnd(true); else roomAct(q.dataset.go); } });
  $("goWalk").addEventListener("click", () => { if (brk) endBreak(true); });
  const b = document.createElement("button"); b.type = "button"; b.className = "zt-room"; b.innerHTML = `<b data-i18n="rm_out">${escapeHtml(t("rm_out"))}</b>`; $("zoneTabs").insertBefore(b, $("zoneTabs").querySelector(".zt-walk")); b.addEventListener("click", e => { e.stopPropagation(); RM.line = false; roomSync(); });
  window.addEventListener("resize", () => { if (RM.on) roomSize(); }); setInterval(roomSync, 150); setInterval(() => { if (RM.on && !document.hidden) roomUi(); }, 600);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { RM.bg = {}; });
})();
