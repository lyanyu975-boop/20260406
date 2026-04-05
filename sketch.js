let targets = [];     // 儲存目標點的陣列
let cols, rows;       // 變為動態計算
let cellW, cellH;     // 動態計算的格子寬高
let targetColor;      // 玩家需要尋找的目標顏色
let winningTarget;    // 儲存正確答案的目標物件
let baseTime = 45;    // 基礎限時（秒）
let startTime;
let gameOver = false;
let gameWon = false;
let level = 1;        // 目前關卡
let highScore = 1;    // 最高紀錄
let lastTimeLeft;     // 追蹤上一秒的時間，用來觸發音效
let osc;              // 音效振盪器

function setup() {
  createCanvas(windowWidth, windowHeight);
  rectMode(CENTER);
  
  // 從瀏覽器讀取最高紀錄
  let savedScore = localStorage.getItem('radarGameHighScore');
  if (savedScore) {
    highScore = parseInt(savedScore);
  }

  // 初始化音效
  osc = new p5.Oscillator('sine');
  osc.amp(0);
  osc.start();
  
  initGame();
}

function initGame(resetLevel = false) {
  if (resetLevel) {
    level = 1;
  }
  
  // 動態計算方格數量：每級增加，例如 Level 1 (11x7) -> Level 5 (15x10)
  cols = 11 + (level - 1);
  rows = 7 + floor((level - 1) * 0.75);

  targets = [];
  cellW = width / cols;
  cellH = height / rows;
  startTime = millis();
  gameOver = false;
  gameWon = false;

  // 根據動態行列初始化方格
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let x = i * cellW + cellW / 2;
      let y = j * cellH + cellH / 2;
      targets.push(new Target(x, y));
    }
  }
  winningTarget = random(targets);
}

function draw() {
  if (gameOver) {
    drawEndScreen();
    return;
  }

  background(20);

  let elapsed = (millis() - startTime) / 1000;
  // 每關減少 5 秒，最少 10 秒
  let currentTimeLimit = max(10, baseTime - (level - 1) * 5);
  let timeLeft = ceil(currentTimeLimit - elapsed);

  // 倒數警告音效：最後 5 秒且秒數改變時
  if (timeLeft <= 5 && timeLeft > 0 && timeLeft !== lastTimeLeft) {
    playTickSound();
  }
  lastTimeLeft = timeLeft;

  if (timeLeft <= 0) {
    timeLeft = 0;
    gameOver = true;
    gameWon = false;
  }

  drawGrid();

  let distToAnswer = dist(mouseX, mouseY, winningTarget.x, winningTarget.y);
  let maxDist = dist(0, 0, width, height);

  for (let t of targets) {
    // 判斷滑鼠是否在該方格內
    if (mouseX > t.x - cellW / 2 && mouseX < t.x + cellW / 2 &&
        mouseY > t.y - cellH / 2 && mouseY < t.y + cellH / 2) {
      t.display(distToAnswer, maxDist);
    }
  }

  fill(255);
  noStroke();
  textAlign(LEFT, TOP);
  textSize(20);
  text("LEVEL: " + level, 20, 20);
  text("剩餘時間: " + timeLeft + "s", 20, 50);
  text("HIGH SCORE: " + highScore, 20, 80);
}

function drawEndScreen() {
  textAlign(CENTER, CENTER);
  if (gameWon) {
    // 勝利特效：隨機顏色背景閃爍
    background(random(255), random(255), random(255), 100);
    fill(255);
    textSize(80);
    text("MISSION SUCCESS!", width / 2, height / 2);
    
    // 下一關按鈕
    drawButton("NEXT LEVEL", width / 2, height / 2 + 120);
  } else {
    // 失敗特效：深紅背景 + 震動文字
    background(50, 0, 0);
    fill(255, 0, 0);
    textSize(80);
    let shakeX = random(-5, 5);
    let shakeY = random(-5, 5);
    text("MISSION FAILED", width / 2 + shakeX, height / 2 + shakeY);
    
    // 重來按鈕
    drawButton("RETRY", width / 2, height / 2 + 120);
  }
}

// 繪製按鈕的輔助函式
function drawButton(txt, x, y) {
  stroke(255);
  strokeWeight(2);
  fill(0, 150);
  rect(x, y, 220, 60, 10);
  noStroke();
  fill(255);
  textSize(28);
  text(txt, x, y);
}

// 播放倒數滴答聲
function playTickSound() {
  osc.freq(440, 0.1);
  osc.amp(0.3, 0.05);
  osc.amp(0, 0.1, 0.1);
}

// 播放過關成功音效
function playWinSound() {
  osc.freq(880, 0.1);
  osc.amp(0.5, 0.1);
  setTimeout(() => osc.freq(1760, 0.1), 100);
  osc.amp(0, 0.5, 0.2);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initGame();
}

function drawGrid() {
  stroke(60);
  strokeWeight(1);
  noFill();
  for (let x = 0; x <= width; x += cellW) {
    line(x, 0, x, height);
  }
  for (let y = 0; y <= height; y += cellH) {
    line(0, y, width, y);
  }
}

// 目標點類別
class Target {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.c = color(random(255), random(255), random(255));
  }

  display(distToAnswer, maxDist) {
    push();
    // 根據距離答案的遠近決定圓點大小
    let dotSize = map(distToAnswer, maxDist, 0, cellH * 0.1, cellH * 0.8);
    fill(this.c);
    noStroke();
    ellipse(this.x, this.y, dotSize, dotSize);
    pop();
  }
}

function mousePressed() {
  // 瀏覽器要求必須有使用者互動才能開啟音效
  userStartAudio();

  if (gameOver) {
    // 檢查是否點擊在按鈕範圍內 (220x60)
    if (mouseX > width / 2 - 110 && mouseX < width / 2 + 110 &&
        mouseY > height / 2 + 120 - 30 && mouseY < height / 2 + 120 + 30) {
      if (gameWon) {
        level++;
        // 更新最高紀錄
        if (level > highScore) {
          highScore = level;
          localStorage.setItem('radarGameHighScore', highScore);
        }
        initGame(false); // 進入下一關，不重置等級
      } else {
        level = max(1, level - 1); // 失敗回到前一關
        initGame(false); 
      }
    }
    return;
  }
  
  // 檢查是否點中正確格子
  let d = dist(mouseX, mouseY, winningTarget.x, winningTarget.y);
  if (d < cellW / 2 && d < cellH / 2) {
    gameOver = true;
    gameWon = true;
    playWinSound();
  }
}
