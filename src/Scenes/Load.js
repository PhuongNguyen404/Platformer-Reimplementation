/*
 * Load.js — Asset preloading and animation creation
 *
 * This scene loads every resource the game needs (tilemap, tileset,
 * character atlas, particle multi-atlas, and sound effects), then
 * defines the three player animations (walk, idle, jump) before
 * immediately transitioning to the Platformer scene.
 */

class Load extends Phaser.Scene {
    constructor() {
        super("loadScene");
    }

    preload() {
        // ---- Tilemap ----
        // JSON level data exported from Tiled
        this.load.tilemapTiledJSON(
            "platformer-level",
            "./assets/platformer-level-1.tmj"
        );

        // ---- Tileset ----
        // Same PNG loaded twice: once as a plain image (for the
        // tilemap renderer) and once as a spritesheet (so we can
        // reference individual tile frames for object-layer sprites
        // like coins and the flag).
        this.load.image("kenny_tilemap_packed", "./assets/tilemap_packed.png");
        this.load.spritesheet("tilemap_sheet", "./assets/tilemap_packed.png", {
            frameWidth: 18,
            frameHeight: 18,
        });

        // ---- Character atlas ----
        // Texture-atlas for the player sprite (square character)
        this.load.atlas(
            "characters",
            "./assets/tilemap-characters-packed.png",
            "./assets/tilemap-characters-packed.json"
        );

        // ---- Particle multi-atlas ----
        // 5 texture pages packed into one multi-atlas; Phaser
        // resolves the correct page automatically by frame name.
        this.load.multiatlas(
            "kenny-particles",
            "./assets/kenny-particles.json",
            "./assets"
        );

        // ---- Sound effects ----
        this.load.audio("jumpSound", "./assets/Sounds/sfx_jump.ogg");
        this.load.audio("coinSound", "./assets/Sounds/sfx_coin.ogg");
        this.load.audio("winSound", "./assets/Sounds/sfx_gem.ogg");
    }

    create() {
        this.createAnimations();
        // All assets are ready — hand off to the gameplay scene
        this.scene.start("platformerScene");
    }

    /* ----------------------------------------------------------
     *  Animation definitions
     *  Frames reference the "characters" atlas keys
     *  (tile_0000.png = idle, tile_0001.png = walk step / jump)
     * ---------------------------------------------------------- */
    createAnimations() {
        // Walk: alternating between the two frames at 15 fps
        this.anims.create({
            key: "walk",
            frames: [
                { key: "characters", frame: "tile_0000.png" },
                { key: "characters", frame: "tile_0001.png" },
            ],
            frameRate: 15,
            repeat: -1,
        });

        // Idle: single still frame
        this.anims.create({
            key: "idle",
            frames: [{ key: "characters", frame: "tile_0000.png" }],
            frameRate: 15,
        });

        // Jump: single still frame (same visual as second walk frame)
        this.anims.create({
            key: "jump",
            frames: [{ key: "characters", frame: "tile_0001.png" }],
            frameRate: 15,
        });
    }
}
