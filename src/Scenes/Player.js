/*
 * Player.js — Custom Arcade-physics sprite with double-jump & dash
 *
 * Encapsulates all player state (jump count, facing) and
 * movement logic so the Platformer scene stays tidy.
 * The class is deliberately simple: the scene still owns
 * input-reading and calls the public methods each frame.
 */

class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, frame) {
        super(scene, x, y, texture, frame);

        // Add to scene display & physics lists
        scene.add.existing(this);
        scene.physics.add.existing(this);

        /* ---- Physics constants (from DESIGN.md) ---- */
        this.ACCELERATION = 260;
        this.DRAG = 900;
        this.MAX_VEL_X = 300;
        this.MAX_VEL_Y = 700;
        this.JUMP_VELOCITY = -500;
        this.DASH_SPEED = 450;
        this.MAX_JUMPS = 2;

        /* ---- Runtime state ---- */
        this.jumpCount = 0;

        /* ---- Body configuration ---- */
        this.setCollideWorldBounds(true);
        this.setMaxVelocity(this.MAX_VEL_X, this.MAX_VEL_Y);
        this.setDragX(this.DRAG);

        // Default facing: right (sprite flipped horizontally)
        this.setFlipX(true);
    }

    /* ----------------------------------------------------------
     *  Movement helpers
     * ---------------------------------------------------------- */

    /** Apply horizontal acceleration based on direction flag. */
    moveLeft() {
        this.setAccelerationX(-this.ACCELERATION);
        this.setFlipX(false);
    }

    moveRight() {
        this.setAccelerationX(this.ACCELERATION);
        this.setFlipX(true);
    }

    /** No directional input → decelerate via drag. */
    idle() {
        this.setAccelerationX(0);
    }

    /**
     * Attempt a jump (first or double).
     * @returns {boolean} true if the jump was performed
     */
    jump() {
        if (this.jumpCount < this.MAX_JUMPS) {
            this.setVelocityY(this.JUMP_VELOCITY);
            this.jumpCount++;
            return true;
        }
        return false;
    }

    /** Reset the jump counter when the player is grounded. */
    resetJumps() {
        if (this.body.blocked.down) {
            this.jumpCount = 0;
        }
    }

    /**
     * Dash in the current facing direction.
     * Overrides horizontal velocity instantly (no acceleration).
     * @returns {boolean} always true (no cooldown)
     */
    dash() {
        const direction = this.flipX ? 1 : -1;
        this.setVelocityX(this.DASH_SPEED * direction);
        return true;
    }

    /* ----------------------------------------------------------
     *  Animation
     * ---------------------------------------------------------- */

    /** Pick the correct animation based on grounded/moving state. */
    updateAnimation() {
        if (this.body.blocked.down) {
            if (Math.abs(this.body.velocity.x) > 10) {
                this.anims.play("walk", true);
            } else {
                this.anims.play("idle", true);
            }
        } else {
            this.anims.play("jump", true);
        }
    }
}
