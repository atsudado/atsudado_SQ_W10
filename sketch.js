// ============================================================
// Week 3 Example 2: Full Fighting Game
// ============================================================

// ------------------------------------------------------------
// GAME STATES
// ------------------------------------------------------------
const STATE_START = "start";
const STATE_FIGHT = "fight";
const STATE_WIN   = "win";

let gameState = STATE_START;
let winner = null;
let roundNumber = 1;
let maxRounds = 3;
let p1Score = 0;
let p2Score = 0;
let roundTransitionTimer = 0;
let roundWinnerLabel = null;

// ------------------------------------------------------------
// SOUNDS & IMAGES
// ------------------------------------------------------------
let hitAirSound;
let punchHitSound;
let winSound;
let bgMusic;
let startMusic;

let startBg, desertBg;

// ------------------------------------------------------------
// FIGHTER CLASS
// ------------------------------------------------------------
class Fighter {
  constructor(x, y, colour, controls, label) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0.5;
    this.maxSpeed = 4;
    this.friction = 0.78;
    this.r = 28;
    this.gravity = 0.35;
    this.jumpForce = -10;
    this.groundY = groundY - 28;

    this.colour = colour;
    this.label = label;
    this.blobT = random(100);

    this.controls = controls;

    this.maxHealth = 3;
    this.health = 3;

    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackDuration = 18;
    this.attackCooldown = 0;
    this.punchReach = 55;
    this.punchDir = 1;

    this.isBlocking = false;
    this.isGrounded = true;

    this.hitFlash = 0;

    this.hitLanded = false;
  }

  update() {
    if (gameState !== STATE_FIGHT || roundTransitionTimer > 0) return;

    this.handleInput();
    this.applyPhysics();

    if (this.isAttacking) {
      this.attackTimer--;
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
        this.hitLanded = false;
        this.attackCooldown = 20;
      }
    }

    if (this.attackCooldown > 0) this.attackCooldown--;
    if (this.hitFlash > 0) this.hitFlash--;
  }

  handleInput() {
    if (keyIsDown(this.controls.left))  this.vx -= this.speed;
    if (keyIsDown(this.controls.right)) this.vx += this.speed;

    this.vx = constrain(this.vx, -this.maxSpeed, this.maxSpeed);

    if (!keyIsDown(this.controls.left) && !keyIsDown(this.controls.right)) {
      this.vx *= this.friction;
    }

    this.isBlocking = keyIsDown(this.controls.block);
  }

  applyPhysics() {
    this.x += this.vx;
    this.x = constrain(this.x, this.r, width - this.r);

    this.vy += this.gravity;
    this.y += this.vy;

    let onPlatform =
      this.vy >= 0 &&
      this.y + this.r >= platform.y &&
      this.y + this.r <= platform.y + platform.h &&
      this.x + this.r >= platform.x &&
      this.x - this.r <= platform.x + platform.w;

    if (onPlatform) {
      this.y = platform.y - this.r;
      this.vy = 0;
      this.isGrounded = true;
    } else if (this.y >= this.groundY) {
      this.y = this.groundY;
      this.vy = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }
  }

  jump() {
    if (!this.isGrounded) return;
    this.vy = this.jumpForce;
    this.isGrounded = false;
  }

  startAttack(targetX) {
    if (this.isAttacking || this.attackCooldown > 0) return;

    this.isAttacking = true;
    this.attackTimer = this.attackDuration;
    this.hitLanded = false;

    this.punchDir = targetX > this.x ? 1 : -1;

    // Play hit-air sound when a punch is thrown
    hitAirSound.play();
  }

  getPunchX() {
    return this.x + this.punchDir * this.punchReach;
  }

  takeHit() {
    if (this.isBlocking) return;

    this.health--;
    this.hitFlash = 12;

    if (this.health <= 0) {
      this.health = 0;
      finishRound(this.label === "P1" ? "P2" : "P1");
    }
  }

  draw() {
    push();

    if (this.isBlocking) {
      noFill();
      stroke(255, 255, 255, 150);
      strokeWeight(3);
      ellipse(this.x, this.y, (this.r + 16) * 2, (this.r + 16) * 2);
    }

    if (this.isAttacking) {
      fill(this.hitFlash > 0 ? color(255) : this.colour);
      noStroke();
      ellipse(this.getPunchX(), this.y, 20, 20);
    }

    fill(this.hitFlash > 0 ? color(255) : this.colour);
    noStroke();

    beginShape();
    let numPoints = 48;
    for (let i = 0; i < numPoints; i++) {
      let angle = (TWO_PI / numPoints) * i;
      let noiseVal = noise(
        cos(angle) * 0.8 + this.blobT,
        sin(angle) * 0.8 + this.blobT,
      );
      let r = this.r + map(noiseVal, 0, 1, -7, 7);
      vertex(this.x + cos(angle) * r, this.y + sin(angle) * r);
    }
    endShape(CLOSE);

    fill(10);
    ellipse(this.x - 9, this.y - 7, 8, 8);
    ellipse(this.x + 9, this.y - 7, 8, 8);

    pop();

    this.blobT += 0.015;
  }
}

// ============================================================
// GLOBAL VARIABLES
// ============================================================
let fighter1, fighter2;
let groundY;
let platform;

// ============================================================
// preload()
// ============================================================
function preload() {
  startBg       = loadImage("assets/images/starting-screen.jpeg");
  desertBg      = loadImage("assets/images/desert-background.jpg");
  hitAirSound   = loadSound("assets/sounds/hit-air.mp3");
  punchHitSound = loadSound("assets/sounds/punch-hit.mp3");
  winSound      = loadSound("assets/sounds/victory.mp3");
  bgMusic       = loadSound("assets/sounds/background-music.mp3");
  startMusic    = loadSound("assets/sounds/starting-music.mp3");
}

// ============================================================
// setup()
// ============================================================
function setup() {
  createCanvas(800, 450);
  groundY = height - 80;
  platform = {
    x: width / 2 - 90,
    y: groundY - 120,
    w: 180,
    h: 16,
  };
  setupFighters();
}

function setupFighters() {
  fighter1 = new Fighter(
    200,
    groundY - 28,
    color(0, 200, 180),
    { left: 65, right: 68, attack: 70, block: 71, jump: 87 },
    "P1",
  );

  fighter2 = new Fighter(
    600,
    groundY - 28,
    color(255, 150, 30),
    { left: LEFT_ARROW, right: RIGHT_ARROW, attack: 75, block: 76, jump: UP_ARROW },
    "P2",
  );
}

// ============================================================
// draw()
// ============================================================
function draw() {
  background(10);

  if (gameState === STATE_START) {
    if (!startMusic.isPlaying()) startMusic.loop();
    drawStartScreen();
  } else if (gameState === STATE_FIGHT) {
    if (roundTransitionTimer > 0) {
      roundTransitionTimer--;
      drawArena();
      fighter1.draw();
      fighter2.draw();
      drawScoreHUD();
      drawRoundTransition();
      if (roundTransitionTimer <= 0) {
        startNextRound();
      }
    } else {
      drawArena();
      updateAndDrawFighters();
      checkHits();
      drawScoreHUD();
      drawHealthBars();
      drawFightHUD();
    }
  } else if (gameState === STATE_WIN) {
    drawArena();
    fighter1.draw();
    fighter2.draw();
    drawWinScreen();
  }
}

// ============================================================
// GAME STATE FUNCTIONS
// ============================================================

function startGame() {
  gameState = STATE_FIGHT;
  winner = null;
  roundNumber = 1;
  p1Score = 0;
  p2Score = 0;
  roundTransitionTimer = 0;
  roundWinnerLabel = null;
  setupFighters();
  if (startMusic.isPlaying()) startMusic.stop();
  if (!bgMusic.isPlaying()) bgMusic.loop();
}

function finishRound(winnerLabel) {
  if (winnerLabel === "P1") p1Score++;
  else p2Score++;

  roundWinnerLabel = winnerLabel;
  roundTransitionTimer = 110;

  if (roundNumber >= maxRounds) {
    let overallWinner = p1Score > p2Score ? "P1" : p2Score > p1Score ? "P2" : null;
    if (overallWinner) {
      endGame(overallWinner);
      return;
    }
  }

  roundNumber = min(roundNumber + 1, maxRounds);
}

function startNextRound() {
  roundTransitionTimer = 0;
  setupFighters();
}

function endGame(winnerLabel) {
  gameState = STATE_WIN;
  winner = winnerLabel;
  roundTransitionTimer = 0;
  bgMusic.stop();
  startMusic.stop();
  winSound.play();
}

// ============================================================
// DRAW FUNCTIONS
// ============================================================

function drawStartScreen() {
  // Desert starting screen background
  image(startBg, 0, 0, width, height);

  fill(255);
  textAlign(CENTER);
  textSize(52);
  text("DIXIT FIGHT", width / 2, height / 2 - 60);

  fill(160);
  textSize(18);
  text("Best of 3 rounds", width / 2, height / 2 - 20);

  textSize(14);
  fill(0, 200, 180);
  text("P1: A/D move   W jump   F attack   G block", width / 2, height / 2 + 30);
  fill(255, 150, 30);
  text("P2: Arrows move   Up jump   K attack   L block", width / 2, height / 2 + 55);

  fill(255);
  textSize(16);
  text("Press ENTER to start", width / 2, height / 2 + 110);
}

function drawWinScreen() {
  fill(0, 0, 0, 160);
  rect(0, 0, width, height);

  fill(winner === "P1" ? color(0, 200, 180) : color(255, 150, 30));
  textAlign(CENTER);
  textSize(56);
  text(winner + " WINS!", width / 2, height / 2 - 30);

  fill(255);
  textSize(18);
  text("Press ENTER to rematch", width / 2, height / 2 + 40);
}

function drawArena() {
  // Desert fight background
  image(desertBg, 0, 0, width, height);

  fill(40);
  noStroke();
  rect(0, groundY, width, height - groundY);

  fill(120, 80, 40);
  noStroke();
  rect(platform.x, platform.y, platform.w, platform.h);
  stroke(180);
  strokeWeight(1);
  line(0, groundY, width, groundY);
}

function updateAndDrawFighters() {
  fighter1.update();
  fighter2.update();
  fighter1.draw();
  fighter2.draw();
}

function checkHits() {
  // Fighter 1 hitting Fighter 2
  if (fighter1.isAttacking && !fighter1.hitLanded) {
    let fistX = fighter1.getPunchX();
    let dist = abs(fistX - fighter2.x);
    if (dist < fighter2.r + 10) {
      fighter2.takeHit();
      punchHitSound.play(); // actual hit lands
      fighter1.hitLanded = true;
    }
  }

  // Fighter 2 hitting Fighter 1
  if (fighter2.isAttacking && !fighter2.hitLanded) {
    let fistX = fighter2.getPunchX();
    let dist = abs(fistX - fighter1.x);
    if (dist < fighter1.r + 10) {
      fighter1.takeHit();
      punchHitSound.play(); // actual hit lands
      fighter2.hitLanded = true;
    }
  }
}

function drawScoreHUD() {
  fill(255, 255, 255, 220);
  textAlign(CENTER);
  textSize(16);
  text("ROUND " + roundNumber + " / " + maxRounds, width / 2, 24);
  textSize(18);
  text("P1 " + p1Score + "   :   " + p2Score + " P2", width / 2, 48);
}

function drawRoundTransition() {
  fill(0, 0, 0, 170);
  rect(0, 0, width, height);

  fill(roundWinnerLabel === "P1" ? color(0, 200, 180) : color(255, 150, 30));
  textAlign(CENTER);
  textSize(42);
  text(roundWinnerLabel + " WINS THE ROUND!", width / 2, height / 2 - 20);

  fill(255);
  textSize(18);
  text("Next up: Round " + roundNumber + " / " + maxRounds, width / 2, height / 2 + 20);
  text("Score: P1 " + p1Score + " - " + p2Score + " P2", width / 2, height / 2 + 50);
}

function drawHealthBars() {
  let barW    = 200;
  let barH    = 18;
  let barY    = 72;
  let padding = 30;

  let p1W = map(fighter1.health, 0, fighter1.maxHealth, 0, barW);
  fill(40);
  rect(padding, barY, barW, barH, 4);
  fill(0, 200, 180);
  rect(padding, barY, p1W, barH, 4);

  let p2W = map(fighter2.health, 0, fighter2.maxHealth, 0, barW);
  fill(40);
  rect(width - padding - barW, barY, barW, barH, 4);
  fill(255, 150, 30);
  rect(width - padding - p2W, barY, p2W, barH, 4);

  fill(255);
  textSize(13);
  noStroke();
  textAlign(LEFT);
  text("P1", padding, barY - 5);
  textAlign(RIGHT);
  text("P2", width - padding, barY - 5);
}

function drawFightHUD() {
  noStroke();
  fill(120);
  textSize(12);
  textAlign(LEFT);
  text("A/D move   W jump   F attack   G block", 16, height - 12);
  textAlign(RIGHT);
  text("Arrows move   Up jump   K attack   L block", width - 16, height - 12);
}

// ============================================================
// keyPressed()
// ============================================================
function keyPressed() {
  if (keyCode === ENTER) {
    if (gameState === STATE_START || gameState === STATE_WIN) {
      startGame();
    }
  }

  if (gameState !== STATE_FIGHT) return;

  if (keyCode === fighter1.controls.jump) {
    fighter1.jump();
  }

  if (keyCode === fighter2.controls.jump) {
    fighter2.jump();
  }

  if (keyCode === 70) {
    fighter1.startAttack(fighter2.x);
  }

  if (keyCode === 75) {
    fighter2.startAttack(fighter1.x);
  }
}