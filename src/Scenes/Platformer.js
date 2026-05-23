class Platformer extends Phaser.Scene {

    constructor() {
        super("platformerScene");
    }

    init() {

        // MOVEMENT
        this.ACCELERATION = 260;
        this.DRAG = 900;

        // GRAVITY
        this.physics.world.gravity.y = 1200;

        // JUMP
        this.JUMP_VELOCITY = -500;

        // DOUBLE JUMP
        this.maxJumps = 2;
        this.jumpCount = 0;

        // DASH
        this.DASH_SPEED = 450;

        // PARTICLES
        this.PARTICLE_VELOCITY = 25;

        // CAMERA
        this.SCALE = 1.8;
    }

    create() {

        // TILEMAP
        this.map = this.add.tilemap(
            "platformer-level-1",
            18,
            18,
            45,
            25
        );

        // TILESET
        this.tileset = this.map.addTilesetImage(
            "kenny_tilemap_packed",
            "tilemap_tiles"
        );

        // GROUND
        this.groundLayer = this.map.createLayer(
            "Ground-n-Platforms",
            this.tileset,
            0,
            0
        );

        // COLLISION
        this.groundLayer.setCollisionByProperty({
            collides: true
        });
        // WATER PARTICLES
this.groundLayer.forEachTile((tile) => {

    if(tile.properties.water) {

        this.add.particles(
            tile.pixelX + tile.width / 2,
            tile.pixelY,
            "kenny-particles",
            {
                frame: ["bubble_01.png"],

                lifespan: 2000,

                speedY: {
                    min: -20,
                    max: -50
                },

                speedX: {
                    min: -5,
                    max: 5
                },

                scale: {
                    start: 0.03,
                    end: 0
                },

                alpha: {
                    start: 0.5,
                    end: 0
                },

                quantity: 1,

                frequency: 500
            }
        );
    }
});

        // COINS
        this.coins = this.map.createFromObjects(
            "Objects",
            {
                name: "coin",
                key: "tilemap_sheet",
                frame: 151
            }
        );

        this.physics.world.enable(
            this.coins,
            Phaser.Physics.Arcade.STATIC_BODY
        );

        this.coinGroup = this.add.group(
            this.coins
        );

        // END GOAL
        this.end = this.map.createFromObjects(
            "Flag",
            {
                name: "end",
                key: "tilemap_sheet",
                frame: 112
            }
        );

        this.physics.world.enable(
            this.end,
            Phaser.Physics.Arcade.STATIC_BODY
        );

        this.endGroup = this.add.group(
            this.end
        );

        // PLAYER
        my.sprite.player = this.physics.add.sprite(
            30,
            345,
            "platformer_characters",
            "tile_0000.png"
        );

        my.sprite.player.setCollideWorldBounds(
            true
        );

        my.sprite.player.setMaxVelocity(
            300,
            700
        );

        // PLAYER COLLISION
        this.physics.add.collider(
            my.sprite.player,
            this.groundLayer
        );

        // SOUNDS
        this.jumpSound = this.sound.add(
            "jumpSound"
        );

        this.coinSound = this.sound.add(
            "coinSound"
        );

        this.winSound = this.sound.add(
            "winSound"
        );

        // VOLUME
        this.jumpSound.setVolume(0.2);

        this.coinSound.setVolume(0.25);

        this.winSound.setVolume(0.35);

        // COIN COLLISION
        this.physics.add.overlap(
            my.sprite.player,
            this.coinGroup,
            (obj1, obj2) => {

                obj2.destroy();

                this.coinSound.play();

                // CAMERA FLASH
                this.cameras.main.flash(
                    80,
                    255,
                    255,
                    255,
                    false
                );
            }
        );

        // END LEVEL
this.physics.add.overlap(
    my.sprite.player,
    this.endGroup,
    () => {

        this.winSound.play();

        this.cameras.main.shake(
            300,
            0.01
        );

        // CENTER TEXT
        this.add.text(
            this.cameras.main.worldView.x +
            this.cameras.main.width / 2,

            this.cameras.main.worldView.y +
            this.cameras.main.height / 2,

            "LEVEL COMPLETE",

            {
                fontSize: "32px",
                color: "#ffffff",
                backgroundColor: "#000000",
                padding: {
                    x: 12,
                    y: 8
                }
            }
        )
        .setOrigin(0.5);

        this.physics.pause();

    }
);

        // INPUT
        cursors = this.input.keyboard.createCursorKeys();

        this.rKey = this.input.keyboard.addKey(
            "R"
        );

        // DASH KEY
        this.shiftKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SHIFT
        );

        // DEBUG
        this.input.keyboard.on(
            "keydown-D",
            () => {

                this.physics.world.drawDebug =
                    !this.physics.world.drawDebug;

                this.physics.world.debugGraphic.clear();

            },
            this
        );

        // WALK PARTICLES
        my.vfx.walking = this.add.particles(
            0,
            0,
            "kenny-particles",
            {
                frame: [
                    "smoke_03.png",
                    "smoke_09.png"
                ],

                scale: {
                    start: 0.02,
                    end: 0.08
                },

                lifespan: 250,

                alpha: {
                    start: 0.7,
                    end: 0
                },

                quantity: 1,

                frequency: 120
            }
        );

        my.vfx.walking.stop();

        // CAMERA
        this.cameras.main.setBounds(
            0,
            0,
            this.map.widthInPixels,
            this.map.heightInPixels
        );

        this.cameras.main.startFollow(
            my.sprite.player,
            true,
            0.12,
            0.12
        );

        this.cameras.main.setDeadzone(
            120,
            60
        );

        this.cameras.main.setZoom(
            this.SCALE
        );
    }

    update() {

        // RESET JUMPS
        if (
            my.sprite.player.body.blocked.down
        ) {

            this.jumpCount = 0;
        }

        // LEFT
        if (cursors.left.isDown) {

            my.sprite.player.setAccelerationX(
                -this.ACCELERATION
            );

            my.sprite.player.resetFlip();

            my.sprite.player.anims.play(
                "walk",
                true
            );

            my.vfx.walking.startFollow(
                my.sprite.player,
                my.sprite.player.displayWidth / 2 - 10,
                my.sprite.player.displayHeight / 2 - 5,
                false
            );

            my.vfx.walking.setParticleSpeed(
                this.PARTICLE_VELOCITY,
                0
            );

            if (
                my.sprite.player.body.blocked.down
            ) {

                my.vfx.walking.start();
            }
        }

        // RIGHT
        else if (cursors.right.isDown) {

            my.sprite.player.setAccelerationX(
                this.ACCELERATION
            );

            my.sprite.player.setFlip(
                true,
                false
            );

            my.sprite.player.anims.play(
                "walk",
                true
            );

            my.vfx.walking.startFollow(
                my.sprite.player,
                -my.sprite.player.displayWidth / 2 + 10,
                my.sprite.player.displayHeight / 2 - 5,
                false
            );

            my.vfx.walking.setParticleSpeed(
                -this.PARTICLE_VELOCITY,
                0
            );

            if (
                my.sprite.player.body.blocked.down
            ) {

                my.vfx.walking.start();
            }
        }

        // IDLE
        else {

            my.sprite.player.setAccelerationX(
                0
            );

            my.sprite.player.setDragX(
                this.DRAG
            );

            my.sprite.player.anims.play(
                "idle",
                true
            );

            my.vfx.walking.stop();
        }

        // DASH
        if (
            Phaser.Input.Keyboard.JustDown(
                this.shiftKey
            )
        ) {

            if(my.sprite.player.flipX) {

                my.sprite.player.setVelocityX(
                    this.DASH_SPEED
                );

            }

            else {

                my.sprite.player.setVelocityX(
                    -this.DASH_SPEED
                );
            }

            // CAMERA SHAKE
            this.cameras.main.shake(
                120,
                0.003
            );
        }

        // JUMP ANIMATION
        if (
            !my.sprite.player.body.blocked.down
        ) {

            my.sprite.player.anims.play(
                "jump",
                true
            );

            my.vfx.walking.stop();
        }

        // DOUBLE JUMP
        if (
            Phaser.Input.Keyboard.JustDown(
                cursors.up
            ) &&
            this.jumpCount < this.maxJumps
        ) {

            my.sprite.player.setVelocityY(
                this.JUMP_VELOCITY
            );

            this.jumpSound.play();

            this.jumpCount++;

            // CAMERA SHAKE
            this.cameras.main.shake(
                80,
                0.002
            );

            // JUMP PARTICLES
            let jumpParticles =
                this.add.particles(
                    my.sprite.player.x,
                    my.sprite.player.y + 10,
                    "kenny-particles",
                    {
                        frame: ["star_06.png"],

                        lifespan: 250,

                        speed: {
                            min: 20,
                            max: 80
                        },

                        scale: {
                            start: 0.04,
                            end: 0
                        },

                        quantity: 6
                    }
                );

            // DESTROY PARTICLES
            this.time.delayedCall(
                300,
                () => {

                    jumpParticles.destroy();

                }
            );
        }

        // RESTART
        if (
            Phaser.Input.Keyboard.JustDown(
                this.rKey
            )
        ) {

            this.scene.restart();
        }
    }
}