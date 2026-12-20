/**
 * Generates a crisp 1280x800 (16:10, matching the 3D parlour box lid frame)
 * antique gold-foil & pine-velvet Christmas Voucher JPEG data URL.
 */
(function (global) {
  "use strict";

  function drawStar(ctx, cx, cy, outerR, innerR, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  function traceTicketPath(ctx, x, y, w, h, r, notchR) {
    const midY = y + h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, midY - notchR);
    ctx.arc(x + w, midY, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, midY + notchR);
    ctx.arc(x, midY, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fitFontSize(ctx, text, maxWidth, startSize, minSize, fontTemplate) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = fontTemplate.replace("{size}", String(size));
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    }
    return minSize;
  }

  global.renderChristmasVoucherCard = function renderChristmasVoucherCard(cfg) {
    const v = cfg || {};
    const W = 1280;
    const H = 800;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Warm cream outer mat so ticket edges stand out cleanly inside the 3D golden frame
    const matGrad = ctx.createLinearGradient(0, 0, W, H);
    matGrad.addColorStop(0, "#f5ead4");
    matGrad.addColorStop(1, "#e8d3b0");
    ctx.fillStyle = matGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Sculpted Pine-Velvet & Burgundy Glow Ticket Body
    const padX = 46;
    const padY = 42;
    const tw = W - padX * 2;
    const th = H - padY * 2;

    ctx.save();
    ctx.shadowColor = "rgba(38, 22, 12, 0.34)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    traceTicketPath(ctx, padX, padY, tw, th, 28, 34);
    const bodyGrad = ctx.createLinearGradient(padX, padY, padX + tw, padY + th);
    bodyGrad.addColorStop(0, "#17342b");
    bodyGrad.addColorStop(0.55, "#10241e");
    bodyGrad.addColorStop(1, "#1e1217");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.restore();

    // Clip decorative glows inside the ticket silhouette
    ctx.save();
    traceTicketPath(ctx, padX, padY, tw, th, 28, 34);
    ctx.clip();

    // Subtle warm candlelight & burgundy glows
    const topGlow = ctx.createRadialGradient(W * 0.5, padY + 30, 20, W * 0.5, padY + 90, 560);
    topGlow.addColorStop(0, "rgba(235, 198, 130, 0.2)");
    topGlow.addColorStop(0.55, "rgba(138, 36, 48, 0.14)");
    topGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(padX, padY, tw, th);

    // Delicate snow / golden starlight flecks (deterministic layout)
    const flecks = [
      [140, 120, 2.5, 0.45], [220, 185, 1.8, 0.3], [1120, 138, 2.8, 0.5],
      [1045, 220, 1.8, 0.32], [175, 650, 2.2, 0.36], [285, 695, 1.6, 0.25],
      [1090, 620, 2.4, 0.38], [970, 118, 1.7, 0.3], [320, 110, 1.9, 0.34],
      [150, 310, 1.6, 0.24], [1135, 315, 2.0, 0.28], [1030, 695, 1.8, 0.26]
    ];
    for (let i = 0; i < flecks.length; i++) {
      const [fx, fy, fr, fa] = flecks[i];
      ctx.fillStyle = `rgba(247, 228, 186, ${fa})`;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer metallic gold ticket outline
    const goldStroke = ctx.createLinearGradient(padX, padY, padX + tw, padY + th);
    goldStroke.addColorStop(0, "#f5e1b5");
    goldStroke.addColorStop(0.45, "#d4a862");
    goldStroke.addColorStop(1, "#f2d89d");

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = goldStroke;
    traceTicketPath(ctx, padX + 1.5, padY + 1.5, tw - 3, th - 3, 27, 34);
    ctx.stroke();

    // Inner hairline antique border
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(235, 204, 146, 0.42)";
    ctx.strokeRect(padX + 26, padY + 24, tw - 52, th - 48);

    // Inner filigree corner marks
    const cx1 = padX + 42, cy1 = padY + 40;
    const cx2 = padX + tw - 42, cy2 = padY + th - 40;
    ctx.fillStyle = "rgba(242, 212, 152, 0.72)";
    drawStar(ctx, cx1 + 6, cy1 + 6, 8, 3, 4);
    drawStar(ctx, cx2 - 6, cy1 + 6, 8, 3, 4);
    drawStar(ctx, cx1 + 6, cy2 - 6, 8, 3, 4);
    drawStar(ctx, cx2 - 6, cy2 - 6, 8, 3, 4);

    // 3. Header Eyebrow Tag
    const tagText = (v.tag || "CHRISTMAS VOUCHER · 2026").toUpperCase();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#dfc086";
    ctx.fillText(`✦   ${tagText}   ✦`, W / 2, 134);

    // 4. Main Serif Title in Metallic Champagne Gold
    const titleText = v.title || "冬日专属兑换券";
    const titleFontTpl = '700 {size}px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif';
    const titleSize = fitFontSize(ctx, titleText, tw - 220, 74, 44, titleFontTpl);
    ctx.font = titleFontTpl.replace("{size}", String(titleSize));
    const titleGrad = ctx.createLinearGradient(W / 2 - 260, 175, W / 2 + 260, 260);
    titleGrad.addColorStop(0, "#fff2d4");
    titleGrad.addColorStop(0.5, "#f2d294");
    titleGrad.addColorStop(1, "#cfa058");
    ctx.fillStyle = titleGrad;
    ctx.fillText(titleText, W / 2, 224);

    // Ornamental divider line with center star
    const divY = 286;
    const lineGrad = ctx.createLinearGradient(W / 2 - 320, divY, W / 2 + 320, divY);
    lineGrad.addColorStop(0, "rgba(235, 204, 146, 0)");
    lineGrad.addColorStop(0.35, "rgba(235, 204, 146, 0.65)");
    lineGrad.addColorStop(0.5, "rgba(235, 204, 146, 0)");
    lineGrad.addColorStop(0.65, "rgba(235, 204, 146, 0.65)");
    lineGrad.addColorStop(1, "rgba(235, 204, 146, 0)");
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 320, divY);
    ctx.lineTo(W / 2 + 320, divY);
    ctx.stroke();
    ctx.fillStyle = "#f2d399";
    drawStar(ctx, W / 2, divY, 11, 4.2, 4);

    // 5. Subtitle
    const subtitle = v.subtitle || "凭此券可随时向我兑换";
    ctx.font = '400 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "rgba(247, 236, 214, 0.78)";
    ctx.fillText(subtitle, W / 2, 344);

    // 6. Central Cream-Tinted Translucent Redemption Panel
    const items = Array.isArray(v.items) && v.items.length
      ? v.items.slice(0, 3)
      : ["热奶茶 / 热拿铁 一杯", "或一顿热乎乎的冬日好吃的"];

    const boxX = 166;
    const boxY = 388;
    const boxW = W - boxX * 2;
    const boxH = 192;

    ctx.fillStyle = "rgba(255, 246, 228, 0.065)";
    ctx.strokeStyle = "rgba(235, 204, 146, 0.34)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(boxX, boxY, boxW, boxH, 18);
    } else {
      const rr = 18;
      ctx.moveTo(boxX + rr, boxY);
      ctx.lineTo(boxX + boxW - rr, boxY);
      ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + rr);
      ctx.lineTo(boxX + boxW, boxY + boxH - rr);
      ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - rr, boxY + boxH);
      ctx.lineTo(boxX + rr, boxY + boxH);
      ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - rr);
      ctx.lineTo(boxX, boxY + rr);
      ctx.quadraticCurveTo(boxX, boxY, boxX + rr, boxY);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    const itemFontTpl = '600 {size}px "Songti SC", "STSong", "PingFang SC", "Microsoft YaHei", serif';
    const startItemSize = items.length >= 3 ? 34 : 40;
    const lineGap = items.length >= 3 ? 52 : 64;
    const firstItemY = boxY + boxH / 2 - ((items.length - 1) * lineGap) / 2;

    items.forEach((line, idx) => {
      const label = String(line || "").trim();
      const sz = fitFontSize(ctx, label, boxW - 88, startItemSize, 24, itemFontTpl);
      ctx.font = itemFontTpl.replace("{size}", String(sz));
      ctx.fillStyle = "#fff5e1";
      ctx.fillText(label, W / 2, firstItemY + idx * lineGap);
    });

    // 7. Footer: Validity + Serial + Crimson Wax Seal Emblem
    const footY = 660;
    const validity = v.validity || "有效期：整个冬天 · 随时找我兑现";
    ctx.font = '500 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#e6c993";
    ctx.fillText(validity, W / 2, footY - 12);

    const serial = v.serial || "NO. 1225";
    ctx.textAlign = "left";
    ctx.font = '600 20px Georgia, "Times New Roman", serif';
    ctx.fillStyle = "rgba(235, 204, 146, 0.56)";
    ctx.fillText(serial, padX + 76, footY + 34);

    // Subtle vintage crimson-gold circular stamp on bottom right
    const sx = W - padX - 134;
    const sy = footY + 4;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.14);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(134, 34, 46, 0.85)";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#f2d294";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 43, 0, Math.PI * 2);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(247, 224, 178, 0.65)";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fce7bf";
    ctx.font = '600 18px "Songti SC", "PingFang SC", serif';
    ctx.fillText(v.stampText || "兑现有效", 0, -2);
    ctx.font = '500 12px Georgia, serif';
    ctx.fillStyle = "rgba(252, 231, 191, 0.8)";
    ctx.fillText("✦ 2026 ✦", 0, 19);
    ctx.restore();

    ctx.restore(); // End clip

    return canvas.toDataURL("image/jpeg", 0.94);
  };

  /**
   * Draws a refined vintage Christmas star & holly header ornament on the
   * parlour's parchment letter stationery (replacing the original Cupid motif).
   */
  global.drawChristmasStationeryHeader = function drawChristmasStationeryHeader(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Subtle antique gold horizontal hairline rules
    const grad = ctx.createLinearGradient(-150, 0, 150, 0);
    grad.addColorStop(0, "rgba(166, 126, 72, 0)");
    grad.addColorStop(0.32, "rgba(166, 126, 72, 0.58)");
    grad.addColorStop(0.5, "rgba(166, 126, 72, 0)");
    grad.addColorStop(0.68, "rgba(166, 126, 72, 0.58)");
    grad.addColorStop(1, "rgba(166, 126, 72, 0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-150, 0);
    ctx.lineTo(150, 0);
    ctx.stroke();

    // Pine & holly sprigs flanking the central star
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.strokeStyle = "rgba(104, 118, 92, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.quadraticCurveTo(68, -10, 108, 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(116, 134, 102, 0.78)";
      for (let i = 0; i < 4; i++) {
        const lx = 36 + i * 17;
        const ly = -2 - (i % 2) * 3;
        ctx.beginPath();
        ctx.ellipse(lx, ly - 5, 7.5, 3, -0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(lx + 4, ly + 6, 7, 2.8, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tiny winter berries
      ctx.fillStyle = "#a83842";
      ctx.beginPath();
      ctx.arc(32, -6, 2.4, 0, Math.PI * 2);
      ctx.arc(37, 5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center eight-point antique gold Christmas star
    ctx.fillStyle = "#c5984f";
    drawStar(ctx, 0, 0, 20, 6.2, 4);
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#dfc086";
    drawStar(ctx, 0, 0, 12, 4.2, 4);
    ctx.restore();

    ctx.fillStyle = "#f9edd4";
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Tiny subtitle below emblem
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 10.5px Georgia, "Times New Roman", serif';
    ctx.fillStyle = "rgba(138, 104, 68, 0.82)";
    ctx.fillText("M E R R Y   C H R I S T M A S", 0, 34);

    ctx.restore();
  };

  /**
   * Draws a small antique gold star flourish at the bottom of the letter page.
   */
  global.drawChristmasStationeryFooter = function drawChristmasStationeryFooter(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#b88946";
    drawStar(ctx, 0, 0, 11, 3.6, 4);
    ctx.restore();
  };
})(window);
