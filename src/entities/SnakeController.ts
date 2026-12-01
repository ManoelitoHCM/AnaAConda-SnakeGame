import 'phaser';

export default class Snake {
    private scene: Phaser.Scene;
    private segments: { x: number, y: number }[];
    private tileWidth: number;
    private tileHeight: number;
    private spriteSheetKey: string;
    public direction: number; // 0: Up, 1: Right, 2: Down, 3: Left
    private lastMovedDirection: number;
    private speed: number;
    private moveDelay: number;
    private growSegments: number;
    private directions: number[][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    private sprites: Phaser.GameObjects.Sprite[]; // Array para armazenar os sprites da cobra

    // Modificadores dos power-ups
    public speedMultiplier = 1;
    public ghost = false; // atravessa o próprio corpo
    private tint: number | null = null;

    constructor(
        scene: Phaser.Scene,
        x: number,
        y: number,
        direction: number,
        speed: number,
        numSegments: number,
        spriteSheetKey: string,
        tileWidth: number,
        tileHeight: number
    ) {
        this.scene = scene;
        this.tileWidth = tileWidth;
        this.tileHeight = tileHeight;
        this.spriteSheetKey = spriteSheetKey;
        this.direction = direction;
        this.lastMovedDirection = direction;
        this.speed = speed;
        this.moveDelay = 0;
        this.growSegments = 0;
        this.sprites = [];

        // Inicializa os segmentos da cobra
        this.segments = [];
        for (let i = 0; i < numSegments; i++) {
            this.segments.push({
                x: x - i * this.directions[direction][0],
                y: y - i * this.directions[direction][1],
            });
        }
    }

    // Ignora a direção oposta à do último passo (não deixa a cobra "voltar" sobre si mesma)
    setDirection(newDirection: number): void {
        if ((newDirection + 2) % 4 !== this.lastMovedDirection) {
            this.direction = newDirection;
        }
    }

    grow(): void {
        this.growSegments++;
    }

    canMove(deltaTime: number): boolean {
        this.moveDelay += deltaTime;
        const maxMoveDelay = 1 / (this.speed * this.speedMultiplier);
        if (this.moveDelay >= maxMoveDelay) {
            // Guarda o tempo excedente para o próximo passo (ritmo estável independente do FPS).
            // O Math.min evita uma rajada de passos depois de um travamento ou da aba ficar em segundo plano.
            this.moveDelay = Math.min(this.moveDelay - maxMoveDelay, maxMoveDelay);
            return true;
        }
        return false;
    }

    move(): void {
        const nextMove = this.nextPosition();
        this.lastMovedDirection = this.direction;

        // Mover segmentos
        for (let i = this.segments.length - 1; i > 0; i--) {
            this.segments[i] = { ...this.segments[i - 1] };
        }

        // Atualizar a posição da cabeça
        this.segments[0] = nextMove;

        // Adicionar novos segmentos
        if (this.growSegments > 0) {
            this.segments.push({ ...this.segments[this.segments.length - 1] });
            this.growSegments--;
        }
    }

    public checkSelfCollision(x: number, y: number): boolean {
        if (this.ghost) return false;
        // A cauda libera a casa dela neste mesmo passo, a menos que a cobra esteja crescendo
        const body = this.growSegments > 0 ? this.segments.slice(1) : this.segments.slice(1, -1);
        return body.some(segment => segment.x === x && segment.y === y);
    }

    public nextPosition(): { x: number, y: number } {
        const head = this.segments[0];
        const nextX = head.x + this.directions[this.direction][0];
        const nextY = head.y + this.directions[this.direction][1];
        return { x: nextX, y: nextY };
    }

    drawSnake(): void {

        // Remove sprites sobrando (não deve acontecer, mas mantém o array consistente)
        while (this.sprites.length > this.segments.length) {
            this.sprites.pop().destroy();
        }

        for (let i = 0; i < this.segments.length; i++) {
            const segment = this.segments[i];
            // Centro da casa (x, y) do mapa
            const tileX = segment.x * this.tileWidth + this.tileWidth / 2;
            const tileY = segment.y * this.tileHeight + this.tileHeight / 2;

            let tx = 0;
            let ty = 0;

            if (i === 0) {
                // Cabeça
                const nseg = this.segments[i + 1];
                if (segment.y < nseg.y) {
                    tx = 3; ty = 0;
                } else if (segment.x > nseg.x) {
                    tx = 4; ty = 0;
                } else if (segment.y > nseg.y) {
                    tx = 4; ty = 1;
                } else if (segment.x < nseg.x) {
                    tx = 3; ty = 1;
                }
            } else if (i === this.segments.length - 1) {
                // Cauda
                const pseg = this.segments[i - 1];
                if (pseg.y < segment.y) {
                    tx = 3; ty = 2;
                } else if (pseg.x > segment.x) {
                    tx = 4; ty = 2;
                } else if (pseg.y > segment.y) {
                    tx = 4; ty = 3;
                } else if (pseg.x < segment.x) {
                    tx = 3; ty = 3;
                }
            } else {
                // Corpo
                const pseg = this.segments[i - 1];
                const nseg = this.segments[i + 1];
                if ((pseg.x < segment.x && nseg.x > segment.x) || (nseg.x < segment.x && pseg.x > segment.x)) {
                    tx = 1; ty = 0;
                } else if ((pseg.x < segment.x && nseg.y > segment.y) || (nseg.x < segment.x && pseg.y > segment.y)) {
                    tx = 2; ty = 0;
                } else if ((pseg.y < segment.y && nseg.y > segment.y) || (nseg.y < segment.y && pseg.y > segment.y)) {
                    tx = 2; ty = 1;
                } else if ((pseg.y < segment.y && nseg.x < segment.x) || (nseg.y < segment.y && pseg.x < segment.x)) {
                    tx = 2; ty = 2;
                } else if ((pseg.x > segment.x && nseg.y < segment.y) || (nseg.x > segment.x && pseg.y < segment.y)) {
                    tx = 0; ty = 1;
                } else if ((pseg.y > segment.y && nseg.x > segment.x) || (nseg.y > segment.y && pseg.x > segment.x)) {
                    tx = 0; ty = 0;
                }
            }

            // Desenhar o segmento da cobra
            const frameIndex = tx + ty * 5;
            let sprite = this.sprites[i];
            if (!sprite) {
                // Só cria sprite novo quando a cobra cresce; nos demais frames apenas reposiciona
                sprite = this.scene.add.sprite(tileX, tileY, this.spriteSheetKey, frameIndex);
                sprite.setDisplaySize(this.tileWidth, this.tileHeight);
                this.sprites.push(sprite);
            } else {
                sprite.setPosition(tileX, tileY);
                sprite.setFrame(frameIndex);
            }
            if (this.tint === null) sprite.clearTint(); else sprite.setTint(this.tint);
            sprite.setAlpha(this.ghost ? 0.55 : 1);
        }
    }

    // Remove partes da cauda, mantendo pelo menos 3
    public shrink(amount: number): void {
        const keep = Math.max(3, this.segments.length - amount);
        this.segments.length = keep;
        this.growSegments = 0;
    }

    public setTint(color: number | null): void {
        this.tint = color;
    }

    public increaseSpeed(amount: number): void {
        this.speed += amount;
    }

    public getSpeed(): number {
        return this.speed;
    }

    getTileWidth(): number {
        return this.tileWidth;
    }

    getTileHeight(): number {
        return this.tileHeight;
    }

    getSegments(): { x: number, y: number }[] {
        return this.segments;
    }
}