/*
 * main.js — Game configuration and boot
 *
 * Creates the Phaser.Game instance with Canvas renderer,
 * pixel-art scaling, and Arcade physics. The scene order
 * determines which scene runs first (Load → Platformer).
 */

const config = {
    type: Phaser.CANVAS,
    pixelArt: true,
    width: 1440,
    height: 900,
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 1200 },
            debug: false,
        },
    },
    scene: [Load, Platformer],
};

const game = new Phaser.Game(config);
