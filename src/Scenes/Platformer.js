/*
 * Platformer.js — Main gameplay scene
 *
 * Organised into small, focused methods so that create() and
 * update() stay short and readable.  Each setup* method handles
 * one concern (level, player, coins, flag, particles, camera,
 * input, collisions).  The update loop delegates to
 * handlePlayerMovement() and handleParticles().
 */

class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
    }

    /* ==========================================================
     *  CREATE — one-time scene setup
     * ========================================================== */
    create() {
        const map = this.setupLevel();
        this.setupPlayer();
        this.setupCoins(map);
        this.setupFlag(map);
        this.setupParticles(map);
        this.setupCamera(map);
        this.setupInput();
        this.setupCollisions();

        // Level-complete flag (prevents further input once won)
        this.levelComplete = false;
    }

    /* ==========================================================
     *  UPDATE — per-frame game loop
     * ========================================================== */
    update() {
        // After level completion only the restart key is active
        if (this.levelComplete) {
            if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
                this.scene.restart();
            }
            return;
        }

        this.handlePlayerMovement();
        this.handleParticles();
        this.handleDebugAndRestart();
    }

    /* ----------------------------------------------------------
     *  Level & tilemap
     * ---------------------------------------------------------- */
    setupLevel() {
        const map = this.add.tilemap("platformer-level");
        // The tileset name must match the "name" field in the .tmj
        const tileset = map.addTilesetImage(
            "kenny_tilemap_packed",
            "kenny_tilemap_packed"
        );

        // Draw the ground / platform layer
        this.groundLayer = map.createLayer("Ground-n-Platforms", tileset, 0, 0);

        // Enable collision on every tile that has the custom
        // boolean property "collides" set to true in Tiled
        this.groundLayer.setCollisionByProperty({ collides: true });

        return map;
    }

    /* ----------------------------------------------------------
     *  Player
     * ---------------------------------------------------------- */
    setupPlayer() {
        // Spawn at world coordinates (30, 345) per DESIGN.md
        this.player = new Player(
            this,
            30,
            345,
            "characters",
            "tile_0000.png"
        );
    }

    /* ----------------------------------------------------------
     *  Coins (from Tiled "Objects" layer)
     * ---------------------------------------------------------- */
    setupCoins(map) {
        // Create sprites for every object named "coin" in the
        // Objects layer.  Tiled tile-objects have their origin at
        // the bottom-left, so we set origin (0,1) to match.
        const coinSprites = map.createFromObjects("Objects", {
            name: "coin",
            key: "tilemap_sheet",
            frame: 151, // tile index 151 = gid 152
            originX: 0,
            originY: 1,
        });

        // Wrap in a static physics group so we can detect overlap
        this.coins = this.physics.add.staticGroup(coinSprites);
    }

    /* ----------------------------------------------------------
     *  Flag (from Tiled "Flag" layer)
     * ---------------------------------------------------------- */
    setupFlag(map) {
        const flagSprites = map.createFromObjects("Flag", {
            name: "end",
            key: "tilemap_sheet",
            frame: 111, // tile index 111 = gid 112
            originX: 0,
            originY: 1,
        });

        this.flag = this.physics.add.staticGroup(flagSprites);
    }

    /* ----------------------------------------------------------
     *  Particle emitters (walk dust, jump burst, water bubbles)
     * ---------------------------------------------------------- */
    setupParticles(map) {
        this.setupWaterParticles(map);
        this.setupWalkEmitter();
        // Jump emitters are created on-the-fly (see emitJumpParticles)
    }

    /** Persistent emitters at each water tile (tiles 33, 53, 73). */
    setupWaterParticles(map) {
        const groundLayer = map.getLayer("Ground-n-Platforms").tilemapLayer;

        for (let col = 0; col < map.width; col++) {
            for (let row = 0; row < map.height; row++) {
                const tile = groundLayer.getTileAt(col, row);
                if (tile && tile.properties && tile.properties.water) {
                    // Place emitter at the tile's top-centre
                    this.add.particles(
                        tile.pixelX + tile.width / 2,
                        tile.pixelY,
                        "kenny-particles",
                        {
                            // bubble_01.png is not in the atlas;
                            // circle_01.png is a small round particle
                            // that serves as a reasonable substitute
                            frame: "circle_01.png",
                            speed: {
                                x: { min: -5, max: 5 },
                                y: { min: -50, max: -20 },
                            },
                            scale: { start: 0.03, end: 0 },
                            alpha: { start: 0.5, end: 0 },
                            lifespan: 2000,
                            quantity: 1,
                            frequency: 500,
                        }
                    );
                }
            }
        }
    }

    /** Continuous walk-dust emitter that follows the player. */
    setupWalkEmitter() {
        // Uses smoke frames from the kenny-particles atlas.
        // The emitter starts paused and is toggled in
        // handleParticles() based on grounded + moving state.
        this.walkEmitter = this.add.particles(0, 0, "kenny-particles", {
            frame: ["smoke_03.png", "smoke_09.png"],
            follow: this.player,
            followOffset: { x: 0, y: 7 },
            scale: { start: 0.02, end: 0.08 },
            lifespan: 250,
            alpha: { start: 0.7, end: 0 },
            quantity: 1,
            frequency: 120,
            speed: 25,
            emitting: false,
        });
    }

    /**
     * One-shot star-burst emitted at the player on each jump.
     * The emitter destroys itself after 300 ms.
     */
    emitJumpParticles() {
        const emitter = this.add.particles(
            this.player.x,
            this.player.y + 10,
            "kenny-particles",
            {
                frame: "star_06.png",
                speed: { min: 20, max: 80 },
                scale: { start: 0.04, end: 0 },
                lifespan: 250,
                quantity: 6,
                emitting: false,
            }
        );
        emitter.explode(6);
        this.time.delayedCall(300, () => emitter.destroy());
    }

    /* ----------------------------------------------------------
     *  Camera
     * ---------------------------------------------------------- */
    setupCamera(map) {
        const cam = this.cameras.main;
        cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        cam.startFollow(this.player, false, 0.12, 0.12);
        cam.setDeadzone(120, 60);
        cam.setZoom(1.8);
    }

    /* ----------------------------------------------------------
     *  Input
     * ---------------------------------------------------------- */
    setupInput() {
        // Arrow keys for movement & jumping
        this.cursors = this.input.keyboard.createCursorKeys();

        // Individual key objects for dash (Shift), restart (R),
        // and physics-debug toggle (D)
        this.dashKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SHIFT
        );
        this.restartKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.R
        );
        this.debugKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.D
        );
    }

    /* ----------------------------------------------------------
     *  Collisions & overlaps
     * ---------------------------------------------------------- */
    setupCollisions() {
        // Player vs. solid tile layer
        this.physics.add.collider(this.player, this.groundLayer);

        // Player vs. coins — overlap so the player walks through
        this.physics.add.overlap(
            this.player,
            this.coins,
            this.collectCoin,
            null,
            this
        );

        // Player vs. flag
        this.physics.add.overlap(
            this.player,
            this.flag,
            this.reachFlag,
            null,
            this
        );
    }

    /* ==========================================================
     *  Per-frame helpers called from update()
     * ========================================================== */

    handlePlayerMovement() {
        // Horizontal movement
        if (this.cursors.left.isDown) {
            this.player.moveLeft();
        } else if (this.cursors.right.isDown) {
            this.player.moveRight();
        } else {
            this.player.idle();
        }

        // Jump (press Up repeatedly for double-jump)
        if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
            if (this.player.jump()) {
                this.sound.play("jumpSound", { volume: 0.2 });
                this.cameras.main.shake(80, 0.002);
                this.emitJumpParticles();
            }
        }

        // Dash (Shift — no cooldown)
        if (Phaser.Input.Keyboard.JustDown(this.dashKey)) {
            this.player.dash();
            this.cameras.main.shake(120, 0.003);
        }

        // Reset double-jump counter when grounded
        this.player.resetJumps();

        // Update sprite animation
        this.player.updateAnimation();
    }

    handleParticles() {
        const onGround = this.player.body.blocked.down;
        const isMoving = Math.abs(this.player.body.velocity.x) > 10;

        // Walk dust: only while moving on the ground
        this.walkEmitter.emitting = onGround && isMoving;

        // Adjust trailing-foot offset based on facing direction
        if (isMoving) {
            const dir = this.player.flipX ? -1 : 1;
            this.walkEmitter.followOffset.x =
                -dir * (this.player.displayWidth / 2 - 10);
            this.walkEmitter.followOffset.y =
                this.player.displayHeight / 2 - 5;
        }
    }

    handleDebugAndRestart() {
        // R — restart level
        if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
            this.scene.restart();
        }

        // D — toggle physics debug overlay
        if (Phaser.Input.Keyboard.JustDown(this.debugKey)) {
            if (!this.physics.world.debugGraphic) {
                this.physics.world.createDebugGraphic();
            } else {
                this.physics.world.debugGraphic.setVisible(
                    !this.physics.world.debugGraphic.visible
                );
            }
        }
    }

    /* ==========================================================
     *  Event callbacks (coin / flag)
     * ========================================================== */

    /** Called when the player overlaps a coin. */
    collectCoin(_player, coin) {
        coin.destroy(); // Remove from scene immediately
        this.sound.play("coinSound", { volume: 0.25 });
        this.cameras.main.flash(80, 255, 255, 255);
    }

    /** Called when the player overlaps the end flag. */
    reachFlag(_player, _flag) {
        // Prevent multiple triggers
        if (this.levelComplete) return;
        this.levelComplete = true;

        // Freeze physics
        this.physics.pause();

        // Win feedback
        this.sound.play("winSound", { volume: 0.35 });
        this.cameras.main.shake(300, 0.01);

        // "LEVEL COMPLETE" banner centred on the camera viewport
        const cam = this.cameras.main;
        this.add
            .text(
                cam.scrollX + cam.width / 2,
                cam.scrollY + cam.height / 2,
                "LEVEL COMPLETE",
                {
                    fontSize: "32px",
                    fill: "#ffffff",
                    backgroundColor: "#000000",
                    padding: { x: 10, y: 5 },
                }
            )
            .setOrigin(0.5)
            .setDepth(100);
    }
}
