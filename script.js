/* =========================================================
   MÔ PHỎNG PROTEIN – KHTN 9
========================================================= */

/* =========================================================
   KẾT NỐI HTML
========================================================= */

const macroCanvas = document.getElementById("macroCanvas");
const microCanvas = document.getElementById("microCanvas");
const temperatureSlider = document.getElementById("temperature");
const resetButton = document.getElementById("reset");
const observeButton =
    document.getElementById("observeButton") ||
    document.getElementById("observe");
const macroCtx = macroCanvas.getContext("2d");
const microCtx = microCanvas.getContext("2d");

/* =========================================================
   BIẾN CHUNG
========================================================= */

let macroW = 0;
let macroH = 0;
let microW = 0;
let microH = 0;

let dpr = window.devicePixelRatio || 1;

let temperature = 0;
let time = 0;
let eggWhiteAmount = 0;

let foamAmount = 0;
let internalBubbleAmount = 0;
let coagulationAmount = 0;
// Trạng thái thí nghiệm
let isObserving = false;
let observationTime = 0;

// Mức biến tính và kết tụ ở vi mô
let proteinDenaturation = 0;
let proteinAggregation = 0;
let pipetteEggWhite = 0;
// Lượng dung dịch HCl trong pipette.
let pipetteHCl = 0;

// Lượng HCl đã được thêm vào ống nghiệm.
let hclAmount = 0;
let speechTimer = null;
// Thời điểm bắt đầu phản ứng với HCl.
let hclReactionStartTime = null;
// Trạng thái kéo pipette HCl.
const hclPipette = {
    x: 0,
    y: 0,
    dragging: false,
    offsetX: 0,
    offsetY: 0
};

const pipette = {
    x: 0,
    y: 0,
    angle: -0.55,
    dragging: false,
    offsetX: 0,
    offsetY: 0
};

const proteins = [];

const proteinColors = [
    "#72a9e8",
    "#897be0",
    "#e19aa8",
    "#68a8dc"
];

const proteinLinks = [];
const waterParticles = [];
// Các ion H+ chuyển động ngẫu nhiên trong khung vi mô.
const hPlusIons = [];

/* =========================================================
   THAY ĐỔI KÍCH THƯỚC CANVAS
========================================================= */

function resizeCanvases() {
    const macroRect = macroCanvas.getBoundingClientRect();
    const microRect = microCanvas.getBoundingClientRect();

    macroW = macroRect.width;
    macroH = macroRect.height;
    microW = microRect.width;
    microH = microRect.height;

    dpr = window.devicePixelRatio || 1;

    macroCanvas.width = macroW * dpr;
    macroCanvas.height = macroH * dpr;

    microCanvas.width = microW * dpr;
    microCanvas.height = microH * dpr;

    macroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    microCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* =========================================================
   RESET VỊ TRÍ PIPETTE
========================================================= */

function resetPipette() {
    pipette.x = macroW * 0.75;
    pipette.y = macroH * 0.76;
    pipette.angle = -0.55;
    pipette.dragging = false;
    pipetteEggWhite = 0;
}

function resetHclPipette() {
    const bottleCenterX = macroW * 0.585;
    const bottleTop = macroH * 0.655;

    // Đặt bầu cao su ở phía trên miệng lọ.
    // Thân pipet kéo dài xuống bên trong lọ.
    hclPipette.x = bottleCenterX;
    hclPipette.y = bottleTop - 30;

    hclPipette.dragging = false;
    hclPipette.offsetX = 0;
    hclPipette.offsetY = 0;

    pipetteHCl = 0;
}

/* =========================================================
   HÀM VẼ HÌNH CHỮ NHẬT BO GÓC
========================================================= */

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

/* =========================================================
   BÓNG
========================================================= */

function addShadow(ctx, blur = 10, alpha = 0.16) {
    ctx.shadowColor = `rgba(30,50,45,${alpha})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
}

function removeShadow(ctx) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

/* =========================================================
   NỀN MỨC VĨ MÔ
   Giữ ảnh nền phòng thí nghiệm từ HTML.
========================================================= */

function drawBackground() {
    // Không vẽ thêm nền hoặc mặt bàn.
}

/* =========================================================
   ỐNG NGHIỆM
========================================================= */

function drawTestTube() {
    const centerX = macroW * 0.47;
    const tubeWidth = macroW * 0.035;
    const tubeHeight = macroH * 0.25;
    const top = macroH * 0.35;

    const x = centerX - tubeWidth / 2;
    const bottom = top + tubeHeight;
    const radius = tubeWidth / 2;

    macroCtx.save();

    // Thân ống nghiệm, đáy bo tròn.
    macroCtx.beginPath();
    macroCtx.moveTo(x, top + radius * 0.35);
    macroCtx.lineTo(x, bottom - radius * 0.75);
    macroCtx.quadraticCurveTo(
        x,
        bottom,
        centerX,
        bottom
    );
    macroCtx.quadraticCurveTo(
        x + tubeWidth,
        bottom,
        x + tubeWidth,
        bottom - radius * 0.75
    );
    macroCtx.lineTo(
        x + tubeWidth,
        top + radius * 0.35
    );
    macroCtx.closePath();

    const glassGradient = macroCtx.createLinearGradient(
        x, 0,
        x + tubeWidth, 0
    );

    glassGradient.addColorStop(0, "rgba(178,220,211,0.42)");
    glassGradient.addColorStop(0.25, "rgba(255,255,255,0.22)");
    glassGradient.addColorStop(0.75, "rgba(211,239,230,0.14)");
    glassGradient.addColorStop(1, "rgba(113,158,147,0.42)");

    macroCtx.fillStyle = glassGradient;
    macroCtx.fill();

    macroCtx.strokeStyle = "#78958c";
    macroCtx.lineWidth = Math.max(1.5, macroW * 0.002);
    macroCtx.stroke();

    
    // Lòng trắng trứng bên trong ống nghiệm.
    if (eggWhiteAmount > 0) {
        // Lòng trắng trứng và HCl cùng làm tăng thể tích chất lỏng.
const totalLiquidAmount = Math.min(
    eggWhiteAmount + hclAmount * 0.12,
    0.65
);

const liquidHeight =
    tubeHeight * Math.min(totalLiquidAmount / 0.65, 1) * 0.72;

        const liquidTop = bottom - liquidHeight;

        const eggGradient = macroCtx.createLinearGradient(
            x, 0, x + tubeWidth, 0
        );

        eggGradient.addColorStop(0, "rgba(249, 244, 218, 0.91)");
        eggGradient.addColorStop(0.5, "rgba(255, 249, 218, 0.96)");
        eggGradient.addColorStop(1, "rgba(247, 241, 216, 0.88)");

        macroCtx.save();

        macroCtx.beginPath();
        macroCtx.moveTo(x + 1, top + radius * 0.35);
        macroCtx.lineTo(x + 1, bottom - radius * 0.75);

        macroCtx.quadraticCurveTo(
            x + 1, bottom - 1,
            centerX, bottom - 1
        );

        macroCtx.quadraticCurveTo(
            x + tubeWidth - 1, bottom - 1,
            x + tubeWidth - 1, bottom - radius * 0.75
        );

        macroCtx.lineTo(
            x + tubeWidth - 1,
            top + radius * 0.35
        );

        macroCtx.closePath();
        macroCtx.clip();

        macroCtx.fillStyle = eggGradient;
        macroCtx.fillRect(
            x,
            liquidTop,
            tubeWidth,
            liquidHeight + radius
        );
        // Dung dịch đục dần khi protein đông tụ.
if (coagulationAmount > 0) {
    macroCtx.fillStyle =
        `rgba(255,255,255,${coagulationAmount * 0.62})`;

    macroCtx.fillRect(
        x,
        liquidTop,
        tubeWidth,
        liquidHeight + radius
    );

    // Những mảng trắng xuất hiện và lớn dần trong lòng trắng.
    for (let i = 0; i < 9; i++) {
        const phase = i * 2.41;

        const progress = Math.min(
            1,
            Math.max(0, (coagulationAmount - i * 0.055) / 0.65)
        );

        if (progress <= 0) continue;

        const cx = centerX +
            Math.sin(phase) * tubeWidth * 0.22;

        const cy = liquidTop +
            liquidHeight * (0.18 + (i % 5) * 0.15);

        const rx = tubeWidth *
            (0.035 + progress * (0.07 + (i % 3) * 0.025));

        const ry = rx * (0.65 + (i % 2) * 0.35);

        macroCtx.beginPath();
        macroCtx.ellipse(
            cx,
            cy,
            rx,
            ry,
            phase,
            0,
            Math.PI * 2
        );

        macroCtx.fillStyle =
            `rgba(255,255,255,${0.35 + progress * 0.65})`;

        macroCtx.fill();
    }
}

        macroCtx.beginPath();
        macroCtx.ellipse(
            centerX,
            liquidTop,
            tubeWidth * 0.42,
            Math.max(1.5, tubeWidth * 0.07),
            0, 0, Math.PI * 2
        );

        macroCtx.fillStyle = "rgba(255, 252, 231, 0.95)";
        macroCtx.fill();

        macroCtx.restore();
    }


    // Miệng ống nghiệm.
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        top + radius * 0.35,
        tubeWidth / 2,
        tubeWidth * 0.15,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(240,250,246,0.85)";
    macroCtx.fill();
    macroCtx.strokeStyle = "#78958c";
    macroCtx.stroke();

    // Vệt sáng dọc thân ống.
    macroCtx.beginPath();
    macroCtx.moveTo(
        x + tubeWidth * 0.18,
        top + radius
    );
    macroCtx.lineTo(
        x + tubeWidth * 0.18,
        bottom - radius * 0.8
    );

    macroCtx.strokeStyle = "rgba(255,255,255,0.8)";
    macroCtx.lineWidth = Math.max(2, macroW * 0.0025);
    macroCtx.stroke();

    macroCtx.restore();

    // Sửa thứ tự tham số và dùng đúng lượng bọt theo nhiệt độ.
    // Chỉ tạo bọt tại bề mặt dung dịch lòng trắng trứng.
const surfaceAmount = Math.min(
    (eggWhiteAmount + hclAmount * 0.12) / 0.65,
    1
);

const surfaceY = bottom - tubeHeight * surfaceAmount * 0.72;

drawInternalBubbles(
    centerX,
    surfaceY,
    0,
    tubeWidth,
    internalBubbleAmount
);

    drawFoam(
    centerX,
    bottom - tubeHeight *
        Math.min(
            (eggWhiteAmount + hclAmount * 0.12) / 0.65,
            1
        ) * 0.72,
    tubeWidth,
    foamAmount
);
}

/* =========================================================
   BỌT TRẮNG TRÊN BỀ MẶT
========================================================= */

function drawFoam(centerX, liquidTop, tubeWidth, amount) {
    if (amount <= 0 || eggWhiteAmount <= 0) return;

    // Bọt chỉ xuất hiện trên bề mặt chất lỏng.
    // Không tạo lớp bọt nhô lên khỏi miệng ống nghiệm.
    const bubbleCount = Math.floor(4 + amount * 18);

    for (let i = 0; i < bubbleCount; i++) {
        const phase = i * 2.13;

        const bx = centerX +
            Math.sin(time * 0.55 + phase) *
            tubeWidth * 0.30;

        const by = liquidTop + 1.5 +
            (i % 3) * 1.3;

        const radius = 0.7 + (i % 3) * 0.35;

        macroCtx.beginPath();
        macroCtx.arc(bx, by, radius, 0, Math.PI * 2);

        macroCtx.fillStyle =
            `rgba(255,255,255,${0.25 + amount * 0.55})`;

        macroCtx.fill();
    }
}function drawFoam(centerX, liquidTop, tubeWidth, amount) {
    if (amount <= 0.02 || eggWhiteAmount <= 0) return;

    const foamWidth = tubeWidth * 0.78;
    const foamHeight = 3 + amount * 5;
    const foamCount = Math.floor(12 + amount * 35);

    macroCtx.save();

    // Giới hạn bọt trong khu vực phía trên dung dịch
    macroCtx.beginPath();
    macroCtx.rect(
        centerX - tubeWidth * 0.43,
        liquidTop - foamHeight - 2,
        tubeWidth * 0.86,
        foamHeight + 5
    );
    macroCtx.clip();

    // Nền lớp bọt trắng
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        liquidTop - 1,
        foamWidth * 0.5,
        foamHeight * 0.55,
        0,
        0,
        Math.PI * 2
    );

    macroCtx.fillStyle = "rgba(248, 248, 240, 0.68)";
    macroCtx.fill();

    // Các bọt nhỏ và vừa tụ sát nhau
    for (let i = 0; i < foamCount; i++) {
        const angle = i * 2.399;
        const spread = Math.sqrt(i / foamCount);

        const x = centerX +
            Math.cos(angle) * spread * foamWidth * 0.46;

        const y = liquidTop - 1 +
            Math.sin(angle) * spread * foamHeight * 0.48;

        const radius =
    (1.1 + 0.9 * (0.5 + 0.5 * Math.sin(i * 5.3))) *
    (0.75 + amount * 0.5);

        macroCtx.beginPath();
        macroCtx.arc(x, y, radius, 0, Math.PI * 2);

        macroCtx.fillStyle = "rgba(255, 255, 255, 0.9)";
        macroCtx.fill();

        macroCtx.strokeStyle = "rgba(215, 220, 210, 0.85)";
        macroCtx.lineWidth = 0.65;
        macroCtx.stroke();
    }

    macroCtx.restore();
}



/* =========================================================
   BỌT NHỎ XUẤT HIỆN TRÊN BỀ MẶT DUNG DỊCH
   Không tạo bọt từ đáy đi lên.
========================================================= */


function drawInternalBubbles(
    centerX,
    liquidTop,
    liquidHeight,
    tubeWidth,
    amount
) {
    if (amount <= 0 || eggWhiteAmount <= 0) return;

    // Tăng số lượng bọt rõ rệt.
    const bubbleCount = Math.floor(20 + amount * 45);

    for (let i = 0; i < bubbleCount; i++) {
        const phase = i * 2.399;

        // Phân bố bọt theo chiều ngang mặt dung dịch.
        const bx = centerX +
            Math.sin(phase * 1.7) * tubeWidth * 0.34;

        // Chỉ dao động nhẹ ngay trên bề mặt.
        const by = liquidTop +
            Math.sin(time * 0.7 + phase) * 0.6;

        // Xen kẽ bọt nhỏ và bọt lớn.
        const radius = 1.4 + (i % 4) * 0.65;

        macroCtx.beginPath();
        macroCtx.arc(bx, by, radius, 0, Math.PI * 2);

        macroCtx.fillStyle =
            `rgba(255,255,255,${0.55 + amount * 0.4})`;
        macroCtx.fill();

        macroCtx.strokeStyle = "rgba(220,215,195,0.7)";
        macroCtx.lineWidth = 0.7;
        macroCtx.stroke();
    }
}



/* =========================================================
   GIÁ ĐỠ ỐNG NGHIỆM - THANH NGANG VÀ NGÀM KẸP
========================================================= */

function drawStand() {
    const tubeCenterX = macroW * 0.47;
    const tubeWidth = macroW * 0.035;

    // Thu gọn chiều cao và bề rộng giá đỡ.
    const standX = macroW * 0.32;
    const baseY = macroH * 0.82;
    const baseHeight = Math.max(15, macroH * 0.018);
    const postWidth = Math.max(8, macroW * 0.012);

    // Vị trí thanh ngang tương ứng với phần giữa ống nghiệm.
    const clampY = macroH * 0.44;
    const clampHeight = Math.max(8, macroH * 0.018);

    // Đế giá đỡ ngắn và gọn hơn.
    const baseWidth = macroW * 0.25;
    const baseX = standX - macroW * 0.025;

    const baseGradient = macroCtx.createLinearGradient(
        baseX, baseY,
        baseX + baseWidth, baseY
    );

    baseGradient.addColorStop(0, "#354d46");
    baseGradient.addColorStop(0.5, "#526a61");
    baseGradient.addColorStop(1, "#354d46");

    macroCtx.fillStyle = baseGradient;
    roundedRect(
        macroCtx,
        baseX,
        baseY,
        baseWidth,
        baseHeight,
        5
    );
    macroCtx.fill();

    // Cột đứng thấp hơn, giữ bề rộng đồng nhất.
    const postTop = macroH * 0.30;

    const poleGradient = macroCtx.createLinearGradient(
        standX - postWidth / 2,
        0,
        standX + postWidth / 2,
        0
    );

    poleGradient.addColorStop(0, "#61756d");
    poleGradient.addColorStop(0.48, "#a4b3ae");
    poleGradient.addColorStop(1, "#50645d");

    macroCtx.fillStyle = poleGradient;
    roundedRect(
        macroCtx,
        standX - postWidth / 2,
        postTop,
        postWidth,
        baseY - postTop + 1,
        postWidth / 2
    );
    macroCtx.fill();

    // Thanh ngang nối từ cột đứng đến ngàm kẹp.
    const jawWidth = tubeWidth * 1.8;
const jawX = tubeCenterX - jawWidth / 2;
const barX = standX;
const barWidth = jawX - barX + 3;

    const barGradient = macroCtx.createLinearGradient(
        0,
        clampY,
        0,
        clampY + clampHeight
    );

    barGradient.addColorStop(0, "#aab8b2");
    barGradient.addColorStop(0.5, "#71847c");
    barGradient.addColorStop(1, "#4b6057");

    macroCtx.fillStyle = barGradient;
    roundedRect(
        macroCtx,
        barX,
        clampY,
        barWidth,
        clampHeight,
        clampHeight / 2
    );
    macroCtx.fill();

    // Ngàm kẹp nằm chính giữa ống nghiệm.
    macroCtx.fillStyle = "#53675f";
    roundedRect(
        macroCtx,
        tubeCenterX - jawWidth / 2,
        clampY - clampHeight * 0.45,
        jawWidth,
        clampHeight * 1.9,
        5
    );
    macroCtx.fill();

    // Đệm kẹp phía trước, cũng căn giữa ống nghiệm.
    macroCtx.fillStyle = "#3d5149";
    roundedRect(
        macroCtx,
        tubeCenterX - tubeWidth * 0.25,
        clampY - clampHeight * 0.32,
        tubeWidth * 0.5,
        clampHeight * 1.55,
        4
    );
    macroCtx.fill();
}
/* =========================================================
   ĐÈN CỒN
   Giữ hàm để không làm mất cấu trúc code.
   Không gọi hàm này khi vẽ cảnh.
========================================================= */

function drawAlcoholLamp() {
    const centerX = macroW * 0.50;
    const tubeTop = macroH * 0.25;
    const tubeHeight = macroH * 0.42;
    const bottom = tubeTop + tubeHeight;
    const baseY = bottom + 25;

    macroCtx.save();

    macroCtx.fillStyle = "rgba(40,50,45,0.16)";
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        baseY + 28,
        32,
        8,
        0,
        0,
        Math.PI * 2
    );
    macroCtx.fill();

    const glass = macroCtx.createLinearGradient(
        centerX - 18,
        0,
        centerX + 18,
        0
    );

    glass.addColorStop(0, "#8fa0a8");
    glass.addColorStop(0.45, "#edf3f6");
    glass.addColorStop(1, "#8798a1");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "#657582";
    macroCtx.lineWidth = 1.5;

    macroCtx.beginPath();
    macroCtx.moveTo(centerX - 16, baseY);
    macroCtx.lineTo(centerX - 12, baseY + 25);

    macroCtx.quadraticCurveTo(
        centerX,
        baseY + 33,
        centerX + 12,
        baseY + 25
    );

    macroCtx.lineTo(centerX + 16, baseY);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    macroCtx.fillStyle = "#4d5660";
    macroCtx.fillRect(centerX - 5, baseY - 5, 10, 9);

    const flameHeight = 8 + temperature * 0.28;
    const flameWidth = 5 + temperature * 0.035;

    const flame = macroCtx.createRadialGradient(
        centerX,
        baseY - 7,
        1,
        centerX,
        baseY - flameHeight / 2,
        flameHeight
    );

    flame.addColorStop(0, "#fff6a1");
    flame.addColorStop(0.45, "#ffad36");
    flame.addColorStop(1, "rgba(255,95,20,0)");

    macroCtx.fillStyle = flame;
    macroCtx.beginPath();

    macroCtx.moveTo(
        centerX,
        baseY - flameHeight
    );

    macroCtx.bezierCurveTo(
        centerX - flameWidth * 1.5,
        baseY - flameHeight * 0.6,
        centerX - flameWidth,
        baseY - 2,
        centerX,
        baseY + 1
    );

    macroCtx.bezierCurveTo(
        centerX + flameWidth,
        baseY - 2,
        centerX + flameWidth * 1.5,
        baseY - flameHeight * 0.6,
        centerX,
        baseY - flameHeight
    );

    macroCtx.fill();
    macroCtx.restore();
}

/* =========================================================
   CỐC LÒNG TRẮNG TRỨNG
========================================================= */

function drawEggWhiteCup() {
    // Thu hẹp cốc và dịch sang trái một chút.
    const centerX = macroW * 0.70;
    const top = macroH * 0.69;
    const width = macroW * 0.080;
    const height = macroH * 0.16;

    // Lòng trắng trứng trong cốc.
    const eggGradient = macroCtx.createLinearGradient(
        0,
        top + height * 0.42,
        0,
        top + height
    );

    eggGradient.addColorStop(0, "#fefae2");
    eggGradient.addColorStop(1, "#f8f2cf");

    macroCtx.fillStyle = eggGradient;
    macroCtx.beginPath();

    macroCtx.moveTo(
        centerX - width * 0.43,
        top + height * 0.43
    );

    macroCtx.lineTo(
        centerX + width * 0.43,
        top + height * 0.43
    );

    macroCtx.lineTo(
        centerX + width * 0.40,
        top + height - 6
    );

    macroCtx.quadraticCurveTo(
        centerX,
        top + height + 2,
        centerX - width * 0.40,
        top + height - 6
    );

    macroCtx.closePath();
    macroCtx.fill();

    // Thành cốc thủy tinh.
    const glass = macroCtx.createLinearGradient(
        centerX - width / 2,
        0,
        centerX + width / 2,
        0
    );

    glass.addColorStop(0, "rgba(110,190,225,0.16)");
    glass.addColorStop(0.3, "rgba(255,255,255,0.52)");
    glass.addColorStop(0.5, "rgba(220,245,250,0.22)");
    glass.addColorStop(0.72, "rgba(255,255,255,0.5)");
    glass.addColorStop(1, "rgba(100,180,220,0.18)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(70,175,220,0.68)";
    macroCtx.lineWidth = 2;

    macroCtx.beginPath();
    macroCtx.moveTo(centerX - width / 2, top);
    macroCtx.lineTo(centerX - width * 0.43, top + height);

    macroCtx.quadraticCurveTo(
        centerX,
        top + height + 4,
        centerX + width * 0.43,
        top + height
    );

    macroCtx.lineTo(centerX + width / 2, top);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Miệng cốc.
    macroCtx.fillStyle = "rgba(225,245,250,0.42)";
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        top,
        width / 2,
        5,
        0,
        0,
        Math.PI * 2
    );
    macroCtx.fill();
    macroCtx.stroke();

    // Nhãn cốc.
    macroCtx.fillStyle = "rgba(252, 252, 252, 0.94)";

    roundedRect(
        macroCtx,
        centerX - width * 0.42,
        top + height * 0.55,
        width * 0.84,
        height * 0.27,
        4
    );

    macroCtx.fill();

    macroCtx.fillStyle = "#35443e";
    macroCtx.textAlign = "center";
    macroCtx.textBaseline = "middle";
    macroCtx.font = `bold ${Math.max(10, macroW * 0.011)}px Arial`;

    macroCtx.fillText(
        "Lòng trắng",
        centerX,
        top + height * 0.65
    );

    macroCtx.fillText(
        "trứng",
        centerX,
        top + height * 0.75
    );
}

/* =========================================================
   VẼ PIPETTE - BẦU CAO SU MÀU ĐỎ
========================================================= */

function drawPipette() {
    macroCtx.save();

    macroCtx.translate(pipette.x, pipette.y);

macroCtx.rotate(pipette.angle);

// Thu ngắn dọc theo thân pipette, giữ nguyên chiều ngang.
macroCtx.scale(1, 0.72);

    addShadow(macroCtx, 9, 0.18);

    // Bầu cao su màu đỏ.
    const bulb = macroCtx.createLinearGradient(-12, 0, 12, 0);

    bulb.addColorStop(0, "#b51e2b");
    bulb.addColorStop(0.45, "#f34b59");
    bulb.addColorStop(1, "#b51e2b");

    macroCtx.fillStyle = bulb;
    macroCtx.beginPath();
    macroCtx.roundRect(-12, -6, 24, 43, 12);
    macroCtx.fill();


    removeShadow(macroCtx);

    // Cổ nối bầu cao su với thân.
    macroCtx.fillStyle = "#a91f2d";
    macroCtx.fillRect(-8, 35, 16, 9);

    // Thân thủy tinh thẳng.
    const glass = macroCtx.createLinearGradient(-7, 0, 7, 0);

    glass.addColorStop(0, "rgba(165,215,205,0.45)");
    glass.addColorStop(0.45, "rgba(255,255,255,0.8)");
    glass.addColorStop(1, "rgba(165,210,202,0.45)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(65,105,96,0.75)";
    macroCtx.lineWidth = 2;

    macroCtx.beginPath();
    macroCtx.moveTo(-7, 41);
    macroCtx.lineTo(-7, 116);
    macroCtx.lineTo(-2, 143);
    macroCtx.lineTo(2, 143);
    macroCtx.lineTo(7, 116);
    macroCtx.lineTo(7, 41);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Lòng trắng trong thân pipette.
    if (pipetteEggWhite > 0) {
        const liquidHeight = 62 * (pipetteEggWhite / 0.4);

        macroCtx.fillStyle = "#fbf5d7";
        macroCtx.beginPath();
        macroCtx.roundRect(
            -5,
            114 - liquidHeight,
            10,
            liquidHeight,
            3
        );
        macroCtx.fill();
    }

    // Đầu pipette phẳng, không nhọn.

macroCtx.stroke();


    macroCtx.restore();
}

/* =========================================================
   PIPETTE ĐẶT THẲNG ĐỨNG TRONG LỌ HCl
   Dựa trên hình dáng pipet cũ, đổi bầu cao su sang xanh dương.
========================================================= */

function drawHCLPipette() {
    macroCtx.save();

    // Tâm pipet: chỉnh hai giá trị này để đặt pipet vào giữa lọ HCl.
    const x = macroW * 0.16;
    const y = macroH * 0.20;

    macroCtx.translate(x, y);

    // Đặt pipet thẳng đứng.
    macroCtx.rotate(0);

    // Bầu cao su màu xanh dương.
    const bulb = macroCtx.createLinearGradient(-12, 0, 12, 0);
    bulb.addColorStop(0, "#1765c1");
    bulb.addColorStop(0.45, "#4b9cff");
    bulb.addColorStop(1, "#1765c1");

    macroCtx.fillStyle = bulb;
    macroCtx.beginPath();
    macroCtx.roundRect(-12, -6, 24, 43, 12);
    macroCtx.fill();

    macroCtx.beginPath();
    macroCtx.moveTo(-9, 2);
    macroCtx.quadraticCurveTo(-13, 10, -8, 17);
    macroCtx.strokeStyle = "rgba(220,240,255,0.75)";
    macroCtx.lineWidth = 2;
    macroCtx.lineCap = "round";
    macroCtx.stroke();

    // Cổ nối bầu cao su với thân.
    macroCtx.fillStyle = "#246eb8";
    macroCtx.fillRect(-8, 35, 16, 9);

    // Thân thủy tinh: giữ nguyên kích thước pipet cũ.
    const glass = macroCtx.createLinearGradient(-7, 0, 7, 0);
    glass.addColorStop(0, "rgba(165,215,205,0.45)");
    glass.addColorStop(0.45, "rgba(255,255,255,0.8)");
    glass.addColorStop(1, "rgba(165,210,202,0.45)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(65,105,96,0.75)";
    macroCtx.lineWidth = 2;

    macroCtx.beginPath();
    macroCtx.moveTo(-7, 41);
    macroCtx.lineTo(-7, 116);
    macroCtx.lineTo(-2, 143);
    macroCtx.lineTo(2, 143);
    macroCtx.lineTo(7, 116);
    macroCtx.lineTo(7, 41);
    macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Đầu hút màu vàng nhạt.
    macroCtx.fillStyle = "#e9d78b";
    macroCtx.beginPath();
    macroCtx.moveTo(-5, 114);
    macroCtx.lineTo(5, 114);
    macroCtx.lineTo(2, 143);
    macroCtx.lineTo(0, 151);
    macroCtx.lineTo(-2, 143);
    macroCtx.closePath();
    macroCtx.fill();

    macroCtx.restore();
}

/* =========================================================
   TẠO PROTEIN VÀ HẠT NƯỚC VI MÔ
========================================================= */

function createProteins() {
    proteins.length = 0;
    proteinLinks.length = 0;

    for (let i = 0; i < 14; i++) {
        proteins.push({
            x: 25 + Math.random() * Math.max(1, microW - 50),
            y: 25 + Math.random() * Math.max(1, microH - 50),

            vx: (Math.random() - 0.5) * 0.18,
            vy: (Math.random() - 0.5) * 0.18,

            phase: Math.random() * Math.PI * 2,
            unfold: 0,
            radius: 10 + Math.random() * 3,
            angle: Math.random() * Math.PI * 2,

            hitByH: false,
            hitTime: null,

            driftAngle: Math.random() * Math.PI * 2,

            // Tốc độ chuyển động riêng của từng protein.
            driftSpeed: 0.25 + Math.random() * 0.45,

            // Giữ các protein ở những vị trí khác nhau.
            networkOffsetX: (Math.random() - 0.5) * 30,
            networkOffsetY: (Math.random() - 0.5) * 30
        });
    }
}
/* =========================================================
   TẠO CÁC PHÂN TỬ NƯỚC
========================================================= */

function createWaterParticles() {
    waterParticles.length = 0;

    for (let i = 0; i < 65; i++) {
        waterParticles.push({
            x: 5 + Math.random() * Math.max(1, microW - 10),
            y: 5 + Math.random() * Math.max(1, microH - 10),
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.2
        });
    }
}
/* =========================================================
   MỨC VI MÔ: ALBUMIN - HCl - ĐÔNG TỤ
========================================================= */
function createHPlusIons(count) {
    hPlusIons.length = 0;

    for (let i = 0; i < count; i++) {
        hPlusIons.push({
            x: 12 + Math.random() * Math.max(1, microW - 24),
            y: 12 + Math.random() * Math.max(1, microH - 24),

            // Hướng ban đầu ngẫu nhiên.
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8,

            phase: Math.random() * Math.PI * 2
        });
    }
}
function drawMicro() {
    microCtx.clearRect(0, 0, microW, microH);

    if (eggWhiteAmount <= 0) return;

    const hasHCl = hclAmount > 0 && isObserving;

const reactionTime = (
    hasHCl && hclReactionStartTime !== null
)
    ? Math.max(0, time - hclReactionStartTime)
    : 0;

// Protein biến tính từ từ sau khi bắt đầu quan sát phản ứng.
// Đây là thời gian minh họa của hoạt ảnh, không phải hằng số thực nghiệm.
const denaturation = hasHCl
    ? Math.min(1, reactionTime / 12)
    : 0;

// Chỉ bắt đầu tập hợp sau giai đoạn biến tính.
// Mức độ tập hợp tăng dần, tránh các chuỗi dồn lại đột ngột.
const aggregation = hasHCl
    ? Math.max(0, Math.min(1, (reactionTime - 10) / 25))
    : 0;

proteinDenaturation = denaturation;
proteinAggregation = aggregation;

    microCtx.save();

    microCtx.beginPath();
    microCtx.rect(0, 0, microW, microH);
    microCtx.clip();

    /* -----------------------------------------
       NỀN NƯỚC VÀ CÁC PHÂN TỬ H2O
    ----------------------------------------- */

    for (const p of waterParticles) {
        p.x += p.vx * (hasHCl ? 1.2 : 0.7);
        p.y += p.vy * (hasHCl ? 1.2 : 0.7);

        if (p.x < 3 || p.x > microW - 3) p.vx *= -1;
        if (p.y < 3 || p.y > microH - 3) p.vy *= -1;

        // Nguyên tử oxy.
        microCtx.beginPath();
        microCtx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        microCtx.fillStyle = "rgba(235, 80, 95, 0.88)";
        microCtx.fill();

        // Hai nguyên tử hydro.
        microCtx.beginPath();
        microCtx.arc(p.x - 3.5, p.y - 2.5, 2, 0, Math.PI * 2);
        microCtx.arc(p.x + 3.5, p.y - 2.5, 2, 0, Math.PI * 2);
        microCtx.fillStyle = "rgba(240, 250, 255, 0.96)";
        microCtx.fill();

        // Liên kết minh họa trong phân tử nước.
        microCtx.beginPath();
        microCtx.moveTo(p.x, p.y);
        microCtx.lineTo(p.x - 3.5, p.y - 2.5);
        microCtx.moveTo(p.x, p.y);
        microCtx.lineTo(p.x + 3.5, p.y - 2.5);
        microCtx.strokeStyle = "rgba(210, 230, 245, 0.65)";
        microCtx.lineWidth = 1;
        microCtx.stroke();
    }

    /* -----------------------------------------
   CÁC ION H+ CHUYỂN ĐỘNG NGẪU NHIÊN
----------------------------------------- */

if (hasHCl) {
    const ionCount = Math.min(
        18,
        5 + Math.ceil(hclAmount * 20)
    );

    // Tạo số ion cần thiết khi bắt đầu quan sát.
    if (hPlusIons.length !== ionCount) {
        createHPlusIons(ionCount);
    }

    for (let i = 0; i < hPlusIons.length; i++) {
        const ion = hPlusIons[i];

        // Thay đổi vận tốc nhẹ, liên tục để ion
        // chuyển động không theo một quỹ đạo cố định.
        ion.vx += (Math.random() - 0.5) * 0.12;
        ion.vy += (Math.random() - 0.5) * 0.12;

        // Giới hạn tốc độ để chuyển động không quá nhanh.
        const maxSpeed = 0.75;
        const speed = Math.hypot(ion.vx, ion.vy);

        if (speed > maxSpeed) {
            ion.vx = ion.vx / speed * maxSpeed;
            ion.vy = ion.vy / speed * maxSpeed;
        }

        ion.x += ion.vx;
        ion.y += ion.vy;

        // Giữ ion trong toàn bộ khung trắng.
        // Gần mép khung, ion đổi hướng và tiếp tục di chuyển.
        const margin = 10;

        if (ion.x < margin) {
            ion.x = margin;
            ion.vx = Math.abs(ion.vx);
        }

        if (ion.x > microW - margin) {
            ion.x = microW - margin;
            ion.vx = -Math.abs(ion.vx);
        }

        if (ion.y < margin) {
            ion.y = margin;
            ion.vy = Math.abs(ion.vy);
        }

        if (ion.y > microH - margin) {
            ion.y = microH - margin;
            ion.vy = -Math.abs(ion.vy);
        }

        // Kiểm tra ion tiến đến gần protein.
        // Va chạm chỉ khởi đầu quá trình biến tính;
        // protein vẫn cần thời gian để bung cuộn.
        for (const p of proteins) {
            const distance = Math.hypot(
                ion.x - p.x,
                ion.y - p.y
            );

            if (
                distance < p.radius + 6 &&
                !p.hitByH
            ) {
                p.hitByH = true;
                p.hitTime = time;
            }
        }

        const pulse =
            1 + Math.sin(time * 1.2 + ion.phase) * 0.05;

        // Quầng sáng quanh ion.
        const glow = microCtx.createRadialGradient(
            ion.x, ion.y, 1,
            ion.x, ion.y, 9 * pulse
        );

        glow.addColorStop(0, "rgba(255,255,150,0.9)");
        glow.addColorStop(1, "rgba(255,190,30,0)");

        microCtx.fillStyle = glow;
        microCtx.beginPath();
        microCtx.arc(
            ion.x,
            ion.y,
            9 * pulse,
            0,
            Math.PI * 2
        );
        microCtx.fill();

        // Hạt ion H+.
        microCtx.beginPath();
        microCtx.arc(
            ion.x,
            ion.y,
            4.5,
            0,
            Math.PI * 2
        );

        microCtx.fillStyle = "#ffd43b";
        microCtx.fill();

        microCtx.strokeStyle = "#fff8c7";
        microCtx.lineWidth = 1;
        microCtx.stroke();

        microCtx.fillStyle = "#855000";
        microCtx.font = "bold 7px Arial";
        microCtx.textAlign = "center";
        microCtx.textBaseline = "middle";
        microCtx.fillText("+", ion.x, ion.y + 0.3);
    }
} else {
    // Chưa quan sát phản ứng thì chưa hiển thị ion H+.
    hPlusIons.length = 0;
}

    /* -----------------------------------------
   VỊ TRÍ PROTEIN KHI BIẾN TÍNH VÀ ĐÔNG TỤ
----------------------------------------- */

// 1. Mỗi protein chỉ bắt đầu bung sau khi ion H+
// thực sự tiến đến gần protein đó.
for (const p of proteins) {
    p.phase += 0.008;

    if (p.hitByH && p.hitTime !== null && isObserving) {
        // Mỗi phân tử cần thời gian riêng để bung.
        const elapsedSinceHit = Math.max(0, time - p.hitTime);

        // Bung chậm trong khoảng 8 giây.
        const targetUnfold = Math.min(1, elapsedSinceHit / 8);

        p.unfold += (targetUnfold - p.unfold) * 0.025;
    }

    // 2. Protein chuyển động riêng lẻ khi chưa bung.
    if (p.unfold < 0.55) {
        p.x += p.vx * 0.5;
        p.y += p.vy * 0.5;

        p.x += Math.sin(time * 0.65 + p.phase) * 0.10;
        p.y += Math.cos(time * 0.58 + p.phase) * 0.10;

        if (p.x < 15 || p.x > microW - 15) p.vx *= -1;
        if (p.y < 15 || p.y > microH - 15) p.vy *= -1;
    }
}

// 3. Protein đã bung tiến lại gần nhau từ từ.
// Lực hút yếu và tăng dần theo mức độ tập hợp.
for (let i = 0; i < proteins.length; i++) {
    const a = proteins[i];

    if (a.unfold < 0.55) continue;

    for (let j = i + 1; j < proteins.length; j++) {
        const b = proteins[j];

        if (b.unfold < 0.55) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.001;

        // Chỉ tương tác khi hai protein ở trong phạm vi này.
        if (distance < 100) {
            const unfoldingLevel = Math.min(
                a.unfold,
                b.unfold
            );

            // Lực hút rất nhỏ, tăng dần khi mức độ tập hợp tăng.
            const attraction =
                0.000012 * aggregation * unfoldingLevel;

            // Không ép các chuỗi chồng lên nhau.
            const gap = distance - 38;

            if (gap > 0) {
                const force = Math.min(
                    gap * attraction,
                    0.008
                );

                a.x += (dx / distance) * force;
                a.y += (dy / distance) * force;

                b.x -= (dx / distance) * force;
                b.y -= (dy / distance) * force;
            }

            // Chuyển động lệch nhẹ để các chuỗi không xếp thành hàng.
            const weave =
                0.0015 * aggregation * unfoldingLevel;

            const direction =
                (i + j) % 2 === 0 ? 1 : -1;

            a.x += (-dy / distance) * weave * direction;
            a.y += ( dx / distance) * weave * direction;

            b.x -= (-dy / distance) * weave * direction;
            b.y -= ( dx / distance) * weave * direction;
        }
    }

    // Protein vẫn dao động nhẹ sau khi tập hợp.
    const mobility = 1 - aggregation * 0.30;

    a.phase += 0.018;

    a.x += Math.sin(time * 0.7 + a.driftAngle) *
        a.driftSpeed * 0.045 * mobility;

    a.y += Math.cos(time * 0.63 + a.driftAngle) *
        a.driftSpeed * 0.045 * mobility;

    // Dao động nhỏ, không đều.
    a.x += (Math.random() - 0.5) * 0.025 * mobility;
    a.y += (Math.random() - 0.5) * 0.025 * mobility;

    // Giữ protein trong khung trắng.
    a.x = Math.max(12, Math.min(microW - 12, a.x));
    a.y = Math.max(12, Math.min(microH - 12, a.y));
}

    /* -----------------------------------------
       VẼ CẤU TRÚC ALBUMIN
       Ban đầu: cuộn chặt.
       Có HCl: bung thành chuỗi.
    ----------------------------------------- */

    for (const p of proteins) {
        const r = p.radius;
        const wobble = hasHCl
    ? Math.sin(p.phase * 2) * denaturation * 3.5
    : Math.sin(p.phase) * 0.5;

        if (p.unfold < 0.15) {
            // Lõi kị nước màu đỏ nằm bên trong.
            microCtx.beginPath();
            microCtx.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2);
            microCtx.fillStyle = "#e75d75";
            microCtx.fill();

            // Các hạt màu xanh bao quanh, tạo cuộn protein.
            for (let k = 0; k < 18; k++) {
                const a = k * Math.PI * 2 / 18;
                const ring = r * (0.48 + (k % 2) * 0.18);

                const bx = p.x + Math.cos(a) * ring;
                const by = p.y + Math.sin(a) * ring;

                microCtx.beginPath();
                microCtx.arc(bx, by, 3.2, 0, Math.PI * 2);
                microCtx.fillStyle = k % 3 === 0
                    ? "#5a9ee8"
                    : "#8875df";
                microCtx.fill();
            }

            // Viền ngoài của khối cầu cuộn.
            microCtx.beginPath();
            microCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
            microCtx.strokeStyle = "rgba(100, 155, 230, 0.75)";
            microCtx.lineWidth = 1.5;
            microCtx.stroke();
        } else {
            // Chuỗi polypeptide duỗi dài dần.
            const length = r * (1.5 + p.unfold * 3.5);
            const segments = 12;

            const points = [];

            for (let k = 0; k <= segments; k++) {
                const t = k / segments;

                const along = (t - 0.5) * length;

                const wave = Math.sin(
                    t * Math.PI * 4 + p.phase
                ) * (2 + p.unfold * 5);

                const x = (
                    p.x +
                    Math.cos(p.angle) * along -
                    Math.sin(p.angle) * wave +
                    wobble
                );

                const y = (
                    p.y +
                    Math.sin(p.angle) * along +
                    Math.cos(p.angle) * wave
                );

                points.push({ x, y });
            }

            // Đường nối của chuỗi.
            microCtx.beginPath();
            microCtx.moveTo(points[0].x, points[0].y);

            for (let k = 1; k < points.length; k++) {
                microCtx.lineTo(points[k].x, points[k].y);
            }

            microCtx.strokeStyle = "#8a70df";
            microCtx.lineWidth = 4;
            microCtx.lineCap = "round";
            microCtx.lineJoin = "round";
            microCtx.stroke();
            

            // Các hạt trên chuỗi: xanh là nhóm ưa nước,
            // đỏ là nhóm kị nước đã lộ ra.
            for (let k = 0; k < points.length; k++) {
                const pt = points[k];

                const hydrophobic = (
                    k % 3 === 0 ||
                    k % 3 === 1
                );

                microCtx.beginPath();
                microCtx.arc(
                    pt.x,
                    pt.y,
                    hydrophobic ? 3 : 2.7,
                    0,
                    Math.PI * 2
                );

                microCtx.fillStyle = hydrophobic
                    ? "#e95772"
                    : "#54a4ee";

                microCtx.fill();
            }
        }
    }

    /* -----------------------------------------
   MẠNG LƯỚI PROTEIN ĐAN XEN VÔ ĐỊNH HÌNH
----------------------------------------- */


if (aggregation > 0) {

    // Chỉ nối khi hai vị trí trên chuỗi protein cách nhau rất gần.
    const linkDistance = 16;

    for (let i = 0; i < proteins.length; i++) {

        const a = proteins[i];
        if (a.unfold < 0.7) continue;

        const pointsA = [];
        const lengthA = a.radius * (1.5 + a.unfold * 3.5);

        for (let k = 0; k <= 12; k++) {
            const t = k / 12;
            const along = (t - 0.5) * lengthA;
            const wave = Math.sin(t * Math.PI * 4 + a.phase) *
                (2 + a.unfold * 5);

            pointsA.push({
                x: a.x + Math.cos(a.angle) * along -
                    Math.sin(a.angle) * wave +
                    Math.sin(a.phase * 2) * denaturation * 3.5,
                y: a.y + Math.sin(a.angle) * along +
                    Math.cos(a.angle) * wave
            });
        }

        for (let j = i + 1; j < proteins.length; j++) {

            const b = proteins[j];
            if (b.unfold < 0.7) continue;

            const pointsB = [];
            const lengthB = b.radius * (1.5 + b.unfold * 3.5);

            for (let k = 0; k <= 12; k++) {
                const t = k / 12;
                const along = (t - 0.5) * lengthB;
                const wave = Math.sin(t * Math.PI * 4 + b.phase) *
                    (2 + b.unfold * 5);

                pointsB.push({
                    x: b.x + Math.cos(b.angle) * along -
                        Math.sin(b.angle) * wave +
                        Math.sin(b.phase * 2) * denaturation * 3.5,
                    y: b.y + Math.sin(b.angle) * along +
                        Math.cos(b.angle) * wave
                });
            }

            let bestA = null;
            let bestB = null;
            let bestDistance = Infinity;

            // Tìm vị trí gần nhau nhất trên hai chuỗi.
            for (let m = 0; m < pointsA.length; m++) {
                for (let n = 0; n < pointsB.length; n++) {

                    if (m % 3 === 2 || n % 3 === 2) continue;

                    const dx = pointsB[n].x - pointsA[m].x;
                    const dy = pointsB[n].y - pointsA[m].y;
                    const distance = Math.hypot(dx, dy);

                    if (distance < bestDistance) {
                        bestDistance = distance;
                        bestA = pointsA[m];
                        bestB = pointsB[n];
                    }
                }
            }

            // Hai chuỗi còn xa thì tuyệt đối không nối.
            if (!bestA || bestDistance >= linkDistance || bestDistance < 1) {
                continue;
            }

            const proximity = (linkDistance - bestDistance) / linkDistance;
            const strength = aggregation * proximity;

            // Đường nối cong rất nhẹ.
            const dx = bestB.x - bestA.x;
            const dy = bestB.y - bestA.y;

            const controlX = (bestA.x + bestB.x) / 2 - dy * 0.08;
            const controlY = (bestA.y + bestB.y) / 2 + dx * 0.08;

            microCtx.beginPath();
            microCtx.moveTo(bestA.x, bestA.y);
            microCtx.quadraticCurveTo(
                controlX,
                controlY,
                bestB.x,
                bestB.y
            );

            microCtx.strokeStyle =
    `rgba(145, 105, 190, ${0.35 + strength * 0.3})`;

microCtx.lineWidth = 0.9;
            microCtx.lineCap = "round";
            microCtx.stroke();
        }
    }
}

    // Mạng lưới trở nên ổn định dần nhưng vẫn giữ
    // các đường cong bất quy tắc.
    if (aggregation > 0.85) {
        microCtx.fillStyle =
            `rgba(150, 130, 195, ${(aggregation - 0.85) * 0.18})`;

        microCtx.fillRect(0, 0, microW, microH);
    }
}

    microCtx.restore();

/* =========================================================
   KIỂM TRA VỊ TRÍ PIPETTE
========================================================= */

function getPipetteTipPosition() {
    // Khớp với đầu hút ở tọa độ 158 trong drawPipette().
    const localY = 158 * 0.72;
    const cos = Math.cos(pipette.angle);
    const sin = Math.sin(pipette.angle);

    return {
        x: pipette.x - localY * sin,
        y: pipette.y + localY * cos
    };
}

/* Vùng nhận diện cốc: giữ nguyên tọa độ hiện tại. */
function isPipetteOverCup() {
    const tip = getPipetteTipPosition();

    const cupX = macroW * 0.70;
    const cupTop = macroH * 0.69;
    const cupWidth = macroW * 0.080;
    const cupHeight = macroH * 0.16;

    return (
        tip.x > cupX - cupWidth * 0.6 &&
        tip.x < cupX + cupWidth * 0.6 &&
        tip.y > cupTop - 15 &&
        tip.y < cupTop + cupHeight + 20
    );
}

/* Vùng nhận diện ống nghiệm: giữ nguyên tọa độ hiện tại. */
function isPipetteOverTube() {
    const tip = getPipetteTipPosition();

    const tubeX = macroW * 0.47;
    const tubeWidth = macroW * 0.043;
    const tubeTop = macroH * 0.36;
    const tubeHeight = macroH * 0.18;

    return (
        tip.x > tubeX - tubeWidth * 0.7 &&
        tip.x < tubeX + tubeWidth * 0.7 &&
        tip.y > tubeTop - 20 &&
        tip.y < tubeTop + tubeHeight + 15
    );
}

/* =========================================================
   THAO TÁC HÚT VÀ CHUYỂN LÒNG TRẮNG
========================================================= */

function suckEggWhite() {
    if (!isPipetteOverCup()) return;

    pipetteEggWhite = Math.min(
        0.4,
        pipetteEggWhite + 0.08
    );
}

function releaseEggWhite() {
    if (pipetteEggWhite <= 0) return;
    if (!isPipetteOverTube()) return;

    eggWhiteAmount = Math.min(
        0.65,
        eggWhiteAmount + pipetteEggWhite
    );

    pipetteEggWhite = 0;

    drawMacro();
    drawMicro();
}
function isHclPipetteTipOverBottle() {
    // Tọa độ đầu pipet sau khi thu nhỏ 75%.
    const tipX = hclPipette.x;
    const tipY = hclPipette.y + 143 * 0.75;

    const centerX = macroW * 0.585;
    const bottleTop = macroH * 0.655;
    const bottleHeight = macroH * 0.19;
    const liquidTop = bottleTop + bottleHeight * 0.53;
    const liquidBottom = bottleTop + bottleHeight * 0.93;

    return (
        tipX >= centerX - macroW * 0.025 &&
        tipX <= centerX + macroW * 0.025 &&
        tipY >= liquidTop &&
        tipY <= liquidBottom
    );
}

function suckHCl() {
    if (!isHclPipetteTipOverBottle()) return;

    // Mỗi lần nhấn chuột, hút thêm một nấc.
    pipetteHCl = Math.min(0.4, pipetteHCl + 0.08);

    drawMacro();
}

function isHclPipetteOverTube() {
    const centerX = macroW * 0.47;
    const tubeWidth = macroW * 0.035;
    const tubeTop = macroH * 0.35;
    const tubeHeight = macroH * 0.25;

    // Đầu hút nằm phía dưới pipette.
    const tipX = hclPipette.x;
    const tipY = hclPipette.y + 122;

    return (
        tipX >= centerX - tubeWidth * 1.5 &&
        tipX <= centerX + tubeWidth * 1.5 &&
        tipY >= tubeTop - 15 &&
        tipY <= tubeTop + tubeHeight + 10
    );
}

function addHclToTube() {
    if (pipetteHCl <= 0) return;
    if (!isHclPipetteOverTube()) return;

    hclAmount = Math.min(1, hclAmount + pipetteHCl);
    pipetteHCl = 0;

    drawMacro();
    drawMicro();
}

/* =========================================================
   KÉO PIPETTE BẰNG CHUỘT
========================================================= */

function getPointerPosition(event) {
    const rect = macroCanvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) * macroW / rect.width,
        y: (event.clientY - rect.top) * macroH / rect.height
    };
}

macroCanvas.addEventListener("pointerdown", event => {
    const point = getPointerPosition(event);


    // Kéo pipette HCl.
    if (
        Math.hypot(
            point.x - hclPipette.x,
            point.y - hclPipette.y
        ) < 35
    ) {
        hclPipette.dragging = true;
        hclPipette.offsetX = point.x - hclPipette.x;
        hclPipette.offsetY = point.y - hclPipette.y;

        macroCanvas.setPointerCapture(event.pointerId);
        return;
    }

    // Giữ nguyên thao tác kéo pipette lòng trắng trứng.
    if (
        Math.hypot(
            point.x - pipette.x,
            point.y - pipette.y
        ) > 40
    ) {
        return;
    }

    pipette.dragging = true;
    pipette.offsetX = point.x - pipette.x;
    pipette.offsetY = point.y - pipette.y;

    macroCanvas.setPointerCapture(event.pointerId);
});

macroCanvas.addEventListener("pointermove", event => {
    const point = getPointerPosition(event);

    if (hclPipette.dragging) {
        hclPipette.x = point.x - hclPipette.offsetX;
        hclPipette.y = point.y - hclPipette.offsetY;
        drawMacro();
        return;
    }

    if (pipette.dragging) {
        pipette.x = point.x - pipette.offsetX;
        pipette.y = point.y - pipette.offsetY;
        drawMacro();
    }
});

function finishPipetteDrag() {
    if (hclPipette.dragging) {
        hclPipette.dragging = false;

        if (isHclPipetteTipOverBottle()) {
    suckHCl();
}
        // Đầu pipet nằm trong ống nghiệm thì chuyển HCl.
        else if (pipetteHCl > 0 && isHclPipetteOverTube()) {
    hclAmount = Math.min(1, hclAmount + pipetteHCl);
    pipetteHCl = 0;

    const bubble = document.getElementById("speechBubble");

if (bubble) {
    bubble.style.display = "none";

    // Hủy bộ đếm cũ nếu có.
    if (speechTimer !== null) {
        clearTimeout(speechTimer);
    }

    speechTimer = setTimeout(() => {
        if (eggWhiteAmount > 0 && hclAmount > 0) {
            bubble.textContent = "Một thời gian sau...";
            bubble.style.display = "block";
        }

        speechTimer = null;
    }, 4000);
}
}

        drawMacro();
        drawMicro();
        return;
    }

    if (!pipette.dragging) return;

    pipette.dragging = false;

    if (isPipetteOverCup()) {
        suckEggWhite();
    } else if (isPipetteOverTube()) {
        releaseEggWhite();
    }

    drawMacro();
    drawMicro();
}

macroCanvas.addEventListener("pointerup", finishPipetteDrag);

macroCanvas.addEventListener("pointercancel", () => {
    pipette.dragging = false;
    hclPipette.dragging = false;
});

/* =========================================================
   VẼ TOÀN BỘ MỨC VĨ MÔ
   Không gọi drawAlcoholLamp() nên không vẽ đèn cồn.
========================================================= */
function drawHclBottle() {
    // Lọ HCl nằm bên trái cốc lòng trắng trứng.
    const centerX = macroW * 0.585;
    const top = macroH * 0.660;
    const width = macroW * 0.065;
    const height = macroH * 0.19;

    macroCtx.save();

    // Thân lọ thủy tinh.
    const glass = macroCtx.createLinearGradient(
        centerX - width / 2,
        0,
        centerX + width / 2,
        0
    );

    glass.addColorStop(0, "rgba(125,190,210,0.32)");
    glass.addColorStop(0.35, "rgba(255,255,255,0.65)");
    glass.addColorStop(0.7, "rgba(230,248,250,0.45)");
    glass.addColorStop(1, "rgba(100,165,190,0.4)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "#76a7b5";
    macroCtx.lineWidth = 1.8;

    macroCtx.beginPath();
    macroCtx.moveTo(centerX - width * 0.28, top);
    macroCtx.lineTo(centerX - width * 0.28, top + height * 0.13);
    macroCtx.lineTo(centerX - width * 0.45, top + height * 0.22);
    macroCtx.lineTo(centerX - width * 0.45, top + height * 0.91);

    macroCtx.quadraticCurveTo(
        centerX - width * 0.45,
        top + height,
        centerX - width * 0.30,
        top + height
    );

    macroCtx.lineTo(centerX + width * 0.30, top + height);

    macroCtx.quadraticCurveTo(
        centerX + width * 0.45,
        top + height,
        centerX + width * 0.45,
        top + height * 0.91
    );

    macroCtx.lineTo(centerX + width * 0.45, top + height * 0.22);
    macroCtx.lineTo(centerX + width * 0.28, top + height * 0.13);
    macroCtx.lineTo(centerX + width * 0.28, top);
    macroCtx.closePath();

    macroCtx.fill();
    macroCtx.stroke();

    // Dung dịch HCl trong lọ.
    macroCtx.fillStyle = "rgba(236, 242, 245, 0.74)";
    macroCtx.beginPath();
    macroCtx.moveTo(
        centerX - width * 0.40,
        top + height * 0.53
    );
    macroCtx.lineTo(
        centerX + width * 0.40,
        top + height * 0.53
    );
    macroCtx.lineTo(
        centerX + width * 0.40,
        top + height * 0.91
    );
    macroCtx.quadraticCurveTo(
        centerX,
        top + height * 0.97,
        centerX - width * 0.40,
        top + height * 0.91
    );
    macroCtx.closePath();
    macroCtx.fill();

    // Cổ lọ.
    macroCtx.fillStyle = "rgba(220,240,245,0.65)";
    macroCtx.fillRect(
        centerX - width * 0.28,
        top - 2,
        width * 0.56,
        height * 0.16
    );

    // Nhãn HCl.
    macroCtx.fillStyle = "rgba(255,255,255,0.94)";
    roundedRect(
        macroCtx,
        centerX - width * 0.42,
        top + height * 0.60,
        width * 0.84,
        height * 0.22,
        3
    );
    macroCtx.fill();

    macroCtx.fillStyle = "#37474f";
    macroCtx.textAlign = "center";
    macroCtx.textBaseline = "middle";
    macroCtx.font = `bold ${Math.max(10, macroW * 0.012)}px Arial`;
    macroCtx.fillText(
        "HCl",
        centerX,
        top + height * 0.71
    );

    // Miệng lọ.
    macroCtx.strokeStyle = "#76a7b5";
    macroCtx.lineWidth = 1.8;
    macroCtx.beginPath();
    macroCtx.ellipse(
        centerX,
        top,
        width * 0.29,
        3,
        0,
        0,
        Math.PI * 2
    );
    macroCtx.stroke();

    macroCtx.restore();
}
function drawHclPipette() {
    macroCtx.save();

    macroCtx.translate(hclPipette.x, hclPipette.y);
    // Thu nhỏ toàn bộ pipet HCl.
macroCtx.scale(1, 0.75);

    // Bầu cao su đỏ, giống pipette cũ.
    const bulb = macroCtx.createLinearGradient(-12, 0, 12, 0);

bulb.addColorStop(0, "#1769d2");
bulb.addColorStop(0.45, "#48a0ff");
bulb.addColorStop(1, "#1769d2");

macroCtx.fillStyle = bulb;
    macroCtx.beginPath();
    macroCtx.roundRect(-12, -6, 24, 43, 12);
    macroCtx.fill();

    // Cổ nối.
    macroCtx.fillStyle = "#1769d2";
    macroCtx.fillRect(-8, 35, 16, 9);

    // Thân pipette thủy tinh.
    const glass = macroCtx.createLinearGradient(-5, 0, 5, 0);
    glass.addColorStop(0, "rgba(165,215,205,0.45)");
    glass.addColorStop(0.45, "rgba(255,255,255,0.85)");
    glass.addColorStop(1, "rgba(165,210,202,0.45)");

    macroCtx.fillStyle = glass;
    macroCtx.strokeStyle = "rgba(65,105,96,0.8)";
    macroCtx.lineWidth = 1.5;

    ;macroCtx.beginPath();
macroCtx.moveTo(-7, 41);
macroCtx.lineTo(-7, 116);
macroCtx.lineTo(-2, 143);
macroCtx.lineTo(2, 143);
macroCtx.lineTo(7, 116);
macroCtx.lineTo(7, 41);
macroCtx.closePath();
    macroCtx.fill();
    macroCtx.stroke();

    // Dung dịch HCl dâng lên từng đoạn từ dưới lên trên.
    if (pipetteHCl > 0) {
        const liquidHeight = 62 * (pipetteHCl / 0.4);
        const liquidBottom = 116;
        const liquidTop = liquidBottom - liquidHeight;

        macroCtx.save();

        // Giới hạn dung dịch nằm bên trong thân pipet.
        macroCtx.beginPath();
        macroCtx.moveTo(-5, 45);
        macroCtx.lineTo(-5, 112);
        macroCtx.lineTo(-2, 137);
        macroCtx.lineTo(2, 137);
        macroCtx.lineTo(5, 112);
        macroCtx.lineTo(5, 45);
        macroCtx.closePath();
        macroCtx.clip();

        // Phần dung dịch đã được hút lên.
        macroCtx.fillStyle = "#e9edf0b6";
        macroCtx.fillRect(
            -4,
            liquidTop,
            8,
            liquidHeight
        );

        // Mặt dung dịch nằm ngang, giống pipet lòng trắng trứng.
        macroCtx.fillStyle = "#f7edc4";
        macroCtx.beginPath();
        macroCtx.ellipse(
            0,
            liquidTop,
            3.8,
            1.8,
            0,
            0,
            Math.PI * 2
        );
        macroCtx.fill();

        macroCtx.restore();
    }


    macroCtx.restore();
}


function drawMacro() {
    macroCtx.clearRect(0, 0, macroW, macroH);

    drawBackground();
    drawTestTube();
    drawStand();

    // Vẽ pipet trước để lọ HCl che phần phía sau.
    drawHclPipette();
    drawHclBottle();

    drawEggWhiteCup();
    drawPipette();
}



/* =========================================================
   ĐIỀU CHỈNH NHIỆT ĐỘ
========================================================= */

if (temperatureSlider) {
    temperatureSlider.addEventListener("input", () => {
        temperature = Number(temperatureSlider.value) || 0;

        if (eggWhiteAmount > 0 && temperature > 0) {
            internalBubbleAmount = Math.min(
                1,
                temperature / 100
            );

            foamAmount = Math.max(
                foamAmount,
                Math.max(0, (temperature - 55) / 70)
            );

            coagulationAmount = Math.max(
                coagulationAmount,
                Math.max(0, (temperature - 40) / 60)
            );
        }

        drawMacro();
        drawMicro();
    });
}

/* =========================================================
   LÀM LẠI THÍ NGHIỆM
========================================================= */
// Hủy lời thoại đang chờ và ẩn bong bóng.
if (speechTimer !== null) {
    clearTimeout(speechTimer);
    speechTimer = null;
}

const bubble = document.getElementById("speechBubble");

if (bubble) {
    bubble.style.display = "none";
    bubble.textContent = "Một thời gian sau...";
}
function resetExperiment() {
    hideSpeechBubble();
    temperature = 0;
    time = 0;
    eggWhiteAmount = 0;
    foamAmount = 0;
    internalBubbleAmount = 0;
    coagulationAmount = 0;
    pipetteEggWhite = 0;
    hclAmount = 0;
    hPlusIons.length = 0;
    isObserving = false;
observationTime = 0;
proteinDenaturation = 0;
proteinAggregation = 0;

hclReactionStartTime = null;
    pipetteHCl = 0;


    if (temperatureSlider) {
        temperatureSlider.value = 0;
    }

    resetPipette();
    resetHclPipette();
    createProteins();
    createWaterParticles();

    drawMacro();
    drawMicro();
}
if (observeButton) {
    observeButton.addEventListener("click", () => {
        if (eggWhiteAmount <= 0 || hclAmount <= 0) return;

        isObserving = true;
        hclReactionStartTime = time;

        coagulationAmount = 0;
        foamAmount = 0;
        internalBubbleAmount = 0;

        for (const p of proteins) {
    p.unfold = 0;
    p.hitByH = false;
    p.hitTime = null;
}

        drawMacro();
        drawMicro();
    });
}
if (resetButton) {
    resetButton.addEventListener("click", resetExperiment);
}
function hideSpeechBubble() {
    if (speechTimer !== null) {
        clearTimeout(speechTimer);
        speechTimer = null;
    }

    const bubble = document.getElementById("speechBubble");

    if (bubble) {
        bubble.hidden = true;
        bubble.style.display = "none";
    }
}
/* =========================================================
   VÒNG LẶP HOẠT ẢNH
========================================================= */
function updateObservation() {
    if (!isObserving || hclReactionStartTime === null) return;

    const elapsed = Math.max(0, time - hclReactionStartTime);

    // Đông tụ bắt đầu rõ hơn sau khi protein có thời gian bung.
    // Hoàn thiện dần trong khoảng 25 giây.
    coagulationAmount = Math.min(
        1,
        Math.max(0, (elapsed - 8) / 17)
    );

    foamAmount = coagulationAmount * 0.65;
    internalBubbleAmount = coagulationAmount * 0.08;

    // Giữ lại trạng thái quan sát để mạng lưới tiếp tục ổn định.
}
function animate() {
    time += 0.016;
updateObservation();
drawMacro();
drawMicro();

    requestAnimationFrame(animate);
}

/* =========================================================
   KHỞI TẠO
========================================================= */

resizeCanvases();
resetPipette();
resetHclPipette();
createProteins();
createWaterParticles();

drawMacro();
drawMicro();
animate();

window.addEventListener("resize", () => {
    resizeCanvases();
    createProteins();
    createWaterParticles();

    drawMacro();
    drawMicro();
});