const gameArea = document.getElementById("gameArea");
const player = document.getElementById("runner");
const obstacleLayer = document.getElementById("obstacleLayer");
const messageBanner = document.getElementById("messageBanner");
const scoreValue = document.getElementById("scoreValue");
const restartButton = document.getElementById("restartButton");
const modeToggle = document.getElementById("modeToggle");

const FRAME_DURATION = 1000 / 60;
const GRAVITY = 0.85;
const JUMP_FORCE = 16;
const BASE_SPEED = 300; // px per second
const SPAWN_INTERVAL_MIN = 950;
const SPAWN_INTERVAL_MAX = 1850;
const DAY_NIGHT_INTERVAL = 26000;
const SCORE_MULTIPLIER = 0.06;
const HOLD_GRAVITY_MULTIPLIER = 0.45;
const RELEASE_GRAVITY_MULTIPLIER = 1.25;
const MAX_HOLD_DURATION_MS = 420;
const JUMP_KEYS = ["Space", "ArrowUp", "KeyW"];
const SPEED_GROWTH_RATE = 4.2; // px per second gained each second
const MAX_SPEED_BONUS = 260;
const PLAYER_HITBOX_SHRINK_X = 26;
const PLAYER_HITBOX_SHRINK_Y = 18;

const gameState = {
  isRunning: false,
  isGameOver: false,
  playerY: 0,
  velocityY: 0,
  lastFrameTime: 0,
  spawnTimer: 0,
  nextSpawnIn: randomRange(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_MAX),
  score: 0,
  dayNightTimer: 0,
  isNight: false,
  jumpHeld: false,
  jumpHoldTime: 0,
  speedBonus: 0,
};

const obstacles = [];
let runTimeline;
let cloudTimeline;

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

function padScore(value) {
  return Math.floor(value).toString().padStart(5, "0");
}

function getPlayerHitboxRect() {
  const rect = player.getBoundingClientRect();
  const halfShrinkX = PLAYER_HITBOX_SHRINK_X / 2;
  const halfShrinkY = PLAYER_HITBOX_SHRINK_Y / 2;
  return {
    left: rect.left + halfShrinkX,
    right: rect.right - halfShrinkX,
    top: rect.top + halfShrinkY,
    bottom: rect.bottom - halfShrinkY,
    width: Math.max(0, rect.width - PLAYER_HITBOX_SHRINK_X),
    height: Math.max(0, rect.height - PLAYER_HITBOX_SHRINK_Y),
  };
}

function setupTimelines() {
  runTimeline = gsap
    .timeline({ repeat: -1, paused: true })
    .to(
      ".penguin__wing--left",
      { duration: 0.24, rotate: -18, yPercent: -8, ease: "sine.inOut" },
      0
    )
    .to(
      ".penguin__wing--right",
      { duration: 0.24, rotate: 22, yPercent: -8, ease: "sine.inOut" },
      0
    )
    .to(
      ".penguin__wing--left",
      { duration: 0.24, rotate: -2, yPercent: 0, ease: "sine.inOut" },
      0.24
    )
    .to(
      ".penguin__wing--right",
      { duration: 0.24, rotate: 6, yPercent: 0, ease: "sine.inOut" },
      0.24
    )
    .to(
      ".penguin__foot--left",
      { duration: 0.24, rotate: 12, yPercent: -8, ease: "sine.inOut" },
      0
    )
    .to(
      ".penguin__foot--right",
      { duration: 0.24, rotate: -12, yPercent: 6, ease: "sine.inOut" },
      0
    )
    .to(
      ".penguin__foot--left",
      { duration: 0.24, rotate: -4, yPercent: 0, ease: "sine.inOut" },
      0.24
    )
    .to(
      ".penguin__foot--right",
      { duration: 0.24, rotate: 4, yPercent: 0, ease: "sine.inOut" },
      0.24
    );

  cloudTimeline = gsap.timeline({ repeat: -1 });
  cloudTimeline.to(".cloud--one", {
    duration: 36,
    xPercent: -140,
    ease: "none",
  });
  cloudTimeline.to(
    ".cloud--two",
    {
      duration: 52,
      xPercent: -160,
      ease: "none",
    },
    0
  );
  cloudTimeline.to(
    ".cloud--three",
    {
      duration: 42,
      xPercent: -120,
      ease: "none",
    },
    0
  );
  cloudTimeline.eventCallback("onRepeat", () => {
    gsap.set(".cloud", { xPercent: 0 });
  });

  const parallaxConfigs = [
    { selector: ".terrain--far", distance: 720, duration: 70 },
    { selector: ".terrain--mid", distance: 640, duration: 45 },
    { selector: ".terrain--near", distance: 520, duration: 24 },
    { selector: ".ground-line", distance: 440, duration: 16 },
  ];

  parallaxConfigs.forEach(({ selector, distance, duration }) => {
    gsap.to(selector, {
      backgroundPositionX: `-=${distance}px`,
      duration,
      ease: "none",
      repeat: -1,
      modifiers: {
        backgroundPositionX: (value) => {
          const numeric = parseFloat(value);
          if (Number.isNaN(numeric)) return "0px";
          return `${numeric % distance}px`;
        },
      },
    });
  });
}

function switchMode(isNight) {
  gameState.isNight = typeof isNight === "boolean" ? isNight : !gameState.isNight;
  document.body.classList.toggle("is-night", gameState.isNight);

  const skyElements = [document.getElementById("sun"), document.getElementById("moon")];

  gsap.to(skyElements[0], {
    duration: 1.2,
    yPercent: gameState.isNight ? 120 : 0,
    opacity: gameState.isNight ? 0 : 1,
    ease: "power2.inOut",
  });

  gsap.to(skyElements[1], {
    duration: 1.2,
    yPercent: gameState.isNight ? 0 : -120,
    opacity: gameState.isNight ? 1 : 0,
    ease: "power2.inOut",
  });

  gsap.to(".scoreboard", {
    duration: 0.6,
    backgroundColor: gameState.isNight
      ? "rgba(18, 24, 53, 0.65)"
      : "rgba(255, 255, 255, 0.55)",
    ease: "power1.out",
  });
}

function resetGameState() {
  obstacles.forEach((obs) => obs.el.remove());
  obstacles.length = 0;

  gameState.isRunning = false;
  gameState.isGameOver = false;
  gameState.playerY = 0;
  gameState.velocityY = 0;
  gameState.score = 0;
  gameState.spawnTimer = 0;
  gameState.nextSpawnIn = randomRange(SPAWN_INTERVAL_MIN, SPAWN_INTERVAL_MAX);
  gameState.lastFrameTime = 0;
  gameState.dayNightTimer = 0;
  gameState.jumpHeld = false;
  gameState.jumpHoldTime = 0;
  gameState.speedBonus = 0;

  player.style.transform = "translateY(0px)";
  scoreValue.textContent = padScore(0);
  messageBanner.querySelector(".message__title").textContent =
    "Tap or press space to start!";
  messageBanner.querySelector(".message__subtitle").textContent =
    "Jump over terrain and avoid drones.";
  messageBanner.classList.remove("is-hidden");

  runTimeline.pause(0);
}

function startGameLoop() {
  if (gameState.isRunning) {
    return;
  }

  messageBanner.classList.add("is-hidden");
  gameState.isRunning = true;
  gameState.isGameOver = false;
  gameState.lastFrameTime = performance.now();
  runTimeline.play();

  requestAnimationFrame(updateFrame);
}

function endGame() {
  if (!gameState.isRunning) {
    return;
  }

  gameState.isRunning = false;
  gameState.isGameOver = true;
  gameState.jumpHeld = false;
  gameState.jumpHoldTime = 0;
  runTimeline.pause();

  messageBanner.querySelector(".message__title").textContent = "Game Over";
  messageBanner.querySelector(".message__subtitle").textContent =
    "Press restart or tap to try again.";
  messageBanner.classList.remove("is-hidden");
}

function jump() {
  if (!gameState.isRunning && !gameState.isGameOver) {
    startGameLoop();
  }

  if (gameState.playerY <= 0.01 && gameState.isRunning) {
    gameState.velocityY = JUMP_FORCE;
    gameState.jumpHoldTime = 0;
    gsap.fromTo(
      ".penguin__body",
      { scaleY: 1, scaleX: 1 },
      { scaleY: 1.08, scaleX: 0.94, duration: 0.12, yoyo: true, repeat: 1 }
    );
  }
}

function spawnObstacle() {
  const isFlying = Math.random() > 0.62;
  const obstacleEl = document.createElement("div");
  obstacleEl.classList.add("obstacle");
  obstacleEl.style.left = "100%";

  const obstacle = {
    el: obstacleEl,
    offset: 0,
    yAdjust: 0,
    type: isFlying ? "flying" : "ground",
  };

  if (isFlying) {
    obstacleEl.classList.add("obstacle--flying");
    obstacleEl.style.top = `${randomRange(18, 42)}%`;
    const eye = document.createElement("span");
    eye.classList.add("obstacle__eye");
    obstacleEl.appendChild(eye);
    obstacle.bobPhase = randomRange(0, Math.PI * 2);
    obstacle.bobSpeed = randomRange(1.1, 1.9);
    obstacle.bobAmplitude = randomRange(8, 18);
  } else {
    const tallChance = Math.random() > 0.7;
    if (tallChance) {
      obstacleEl.classList.add("obstacle--tall");
    }
  }

  obstacleLayer.appendChild(obstacleEl);
  obstacles.push(obstacle);
}

function updateObstacles(deltaSeconds) {
  const movementSpeed = BASE_SPEED + gameState.speedBonus;

  const playerRect = getPlayerHitboxRect();

  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const obstacle = obstacles[i];
    obstacle.offset += movementSpeed * deltaSeconds;

    if (obstacle.type === "flying") {
      obstacle.bobPhase += obstacle.bobSpeed * deltaSeconds;
      obstacle.yAdjust = Math.sin(obstacle.bobPhase) * obstacle.bobAmplitude;
    }

    obstacle.el.style.transform = `translateX(-${obstacle.offset}px) translateY(${obstacle.yAdjust}px)`;

    const obstacleRectNow = obstacle.el.getBoundingClientRect();
    if (
      playerRect.left < obstacleRectNow.right - 8 &&
      playerRect.right > obstacleRectNow.left + 8 &&
      playerRect.top < obstacleRectNow.bottom - 12 &&
      playerRect.bottom > obstacleRectNow.top + 12
    ) {
      endGame();
      return;
    }

    const gameRect = gameArea.getBoundingClientRect();
    if (obstacleRectNow.right < gameRect.left - 120) {
      obstacle.el.remove();
      obstacles.splice(i, 1);
    }
  }
}

function updateFrame(timestamp) {
  if (!gameState.isRunning) {
    return;
  }

  const deltaMs = timestamp - gameState.lastFrameTime;
  const deltaSeconds = deltaMs / 1000;
  const deltaRatio = Math.min(1.6, deltaMs / FRAME_DURATION);
  gameState.lastFrameTime = timestamp;

  gameState.speedBonus = Math.min(
    gameState.speedBonus + SPEED_GROWTH_RATE * deltaSeconds,
    MAX_SPEED_BONUS
  );

  if (gameState.jumpHeld && (gameState.playerY > 0 || gameState.velocityY > 0)) {
    gameState.jumpHoldTime = Math.min(
      gameState.jumpHoldTime + deltaMs,
      MAX_HOLD_DURATION_MS + 120
    );
  } else if (gameState.playerY <= 0 && gameState.velocityY <= 0) {
    gameState.jumpHoldTime = 0;
  }

  const holdActive =
    gameState.jumpHeld &&
    gameState.velocityY > 0 &&
    gameState.jumpHoldTime <= MAX_HOLD_DURATION_MS;
  const gravityScale = holdActive ? HOLD_GRAVITY_MULTIPLIER : RELEASE_GRAVITY_MULTIPLIER;

  gameState.velocityY -= GRAVITY * gravityScale * deltaRatio;
  gameState.playerY += gameState.velocityY * deltaRatio;

  if (gameState.playerY <= 0) {
    gameState.playerY = 0;
    gameState.velocityY = 0;
  }

  player.style.transform = `translateY(${-gameState.playerY}px)`;

  gameState.score += deltaMs * SCORE_MULTIPLIER;
  scoreValue.textContent = padScore(gameState.score);

  gameState.spawnTimer += deltaMs;
  if (gameState.spawnTimer >= gameState.nextSpawnIn) {
    spawnObstacle();
    gameState.spawnTimer = 0;
    const difficulty = Math.max(0.65, 1.2 - Math.min(gameState.score / 1800, 0.9));
    gameState.nextSpawnIn = randomRange(
      SPAWN_INTERVAL_MIN * difficulty,
      SPAWN_INTERVAL_MAX * difficulty
    );
  }

  updateObstacles(deltaSeconds);

  gameState.dayNightTimer += deltaMs;
  if (gameState.dayNightTimer >= DAY_NIGHT_INTERVAL) {
    switchMode();
    gameState.dayNightTimer = 0;
  }

  requestAnimationFrame(updateFrame);
}

function handleKeyDown(event) {
  if (JUMP_KEYS.includes(event.code)) {
    event.preventDefault();
    gameState.jumpHeld = true;
    if (!event.repeat) {
      jump();
    }
  }
}

function handleKeyUp(event) {
  if (JUMP_KEYS.includes(event.code)) {
    gameState.jumpHeld = false;
  }
}

function handlePointer(event) {
  if (event.type === "pointerdown" || event.type === "touchstart") {
    gameState.jumpHeld = true;
    jump();
  }
}

function handlePointerRelease() {
  gameState.jumpHeld = false;
}

function init() {
  setupTimelines();
  switchMode(false);
  resetGameState();

  document.addEventListener("keydown", handleKeyDown);
  document.addEventListener("keyup", handleKeyUp);
  gameArea.addEventListener("pointerdown", handlePointer);
  gameArea.addEventListener("touchstart", handlePointer, { passive: true });
  window.addEventListener("pointerup", handlePointerRelease);
  window.addEventListener("pointercancel", handlePointerRelease);
  window.addEventListener("touchend", handlePointerRelease);
  window.addEventListener("touchcancel", handlePointerRelease);
  restartButton.addEventListener("click", () => {
    resetGameState();
    startGameLoop();
  });
  messageBanner.addEventListener("click", () => {
    if (!gameState.isRunning) {
      startGameLoop();
    }
  });

  modeToggle.addEventListener("click", () => {
    switchMode();
    gameState.dayNightTimer = 0;
  });

  window.addEventListener("blur", () => {
    if (gameState.isRunning) {
      endGame();
    }
    handlePointerRelease();
  });
}

window.addEventListener("load", init);
