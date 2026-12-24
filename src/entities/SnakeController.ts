import 'phaser';

// dir: direção em que a cobra andou para entrar nesta casa. O desenho usa isso para achar as
// partes vizinhas mesmo quando elas estão longe no mapa (passou pela cerca ou por um portal).
type Segment = { x: number, y: number, dir: number };

export default class Snake {
    private scene: Phaser.Scene;
    private segments: Segment[];
    private tileWidth: number;
    private tileHeight: number;
    private spriteSheetKey: string;
    public direction: number; // 0: Up, 1: Right, 2: Down, 3: Left
    private lastMovedDirection: number;
    private queuedDirection: number | null = null; // segunda curva pedida dentro do mesmo passo (retorno rápido)
    private speed: number;
    private moveDelay: number;
    private growSegments: number;
    private directions: number[][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    private sprites: Phaser.GameObjects.Sprite[]; // Array para armazenar os sprites da cobra

    // Modificadores dos power-ups
    public speedMultiplier = 1;
    public ghost = false; // atravessa o próprio corpo
    public shielded = false; // logo depois de continuar a partida: atravessa o corpo e pisca
    private tint: number | null = null;

    // Regra do modo de jogo para o próximo passo (sem cerca, portais). Padrão: anda normalmente.
    public resolveMove: (target: { x: number, y: number }, dx: number, dy: number) => { x: number, y: number } =
        (target) => target;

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
                dir: direction,
            });
        }
    }

    // A direção oposta à do último passo não vale (a cobra "voltaria" sobre si mesma). Mas se já há uma
    // curva pedida neste passo, ela é a segunda metade de um retorno e fica para o passo seguinte.
    setDirection(newDirection: number): void {
        if ((newDirection + 2) % 4 !== this.lastMovedDirection) {
            this.direction = newDirection;
            this.queuedDirection = null;
        } else if (this.isTurning()) {
            this.queuedDirection = newDirection;
        }
    }

    /** Já há uma curva pedida para o próximo passo. */
    isTurning(): boolean {
        return this.direction !== this.lastMovedDirection;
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
        this.segments[0] = { ...nextMove, dir: this.direction };

        // Adicionar novos segmentos
        if (this.growSegments > 0) {
            this.segments.push({ ...this.segments[this.segments.length - 1] });
            this.growSegments--;
        }

        if (this.queuedDirection !== null) {
            this.direction = this.queuedDirection;
            this.queuedDirection = null;
        }
    }

    public checkSelfCollision(x: number, y: number): boolean {
        if (this.ghost || this.shielded) return false;
        // A cauda libera a casa dela neste mesmo passo, a menos que a cobra esteja crescendo
        const body = this.growSegments > 0 ? this.segments.slice(1) : this.segments.slice(1, -1);
        return body.some(segment => segment.x === x && segment.y === y);
    }

    public nextPosition(): { x: number, y: number } {
        const head = this.segments[0];
        const [dx, dy] = this.directions[this.direction];
        return this.resolveMove({ x: head.x + dx, y: head.y + dy }, dx, dy);
    }

    // Onde a parte vizinha estaria se fosse colada nesta (vale também do outro lado da cerca ou do portal)
    private towardPrevious(i: number): { x: number, y: number } {
        const [dx, dy] = this.directions[this.segments[i - 1].dir];
        return { x: this.segments[i].x + dx, y: this.segments[i].y + dy };
    }

    private towardNext(i: number): { x: number, y: number } {
        const [dx, dy] = this.directions[this.segments[i].dir];
        return { x: this.segments[i].x - dx, y: this.segments[i].y - dy };
    }

    drawSnake(): void {

        // Remove os sprites que sobram quando a cobra encolhe (kiwi)
        while (this.sprites.length > this.segments.length) {
            this.sprites.pop()!.destroy();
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
                const nseg = this.towardNext(i);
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
                const pseg = this.towardPrevious(i);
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
                const pseg = this.towardPrevious(i);
                const nseg = this.towardNext(i);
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
            const blink = this.shielded && Math.floor(this.scene.time.now / 150) % 2 === 0;
            sprite.setAlpha(blink ? 0.3 : this.ghost ? 0.55 : 1);
        }
    }

    /**
     * Continuar a partida: a cauda vira a cabeça e a cobra sai por onde a cauda acabou de passar,
     * casa que ficou livre no último passo (e que existe no mapa, mesmo encostada na cerca).
     */
    public reverse(): void {
        const old = this.segments;
        const n = old.length - 1;
        // Cada parte guarda a direção em que entrou na casa; de trás para frente, é a oposta da vizinha
        this.segments = old.map((_, j) => {
            const segment = old[n - j];
            const from = j < n ? old[n - j - 1] : old[0];
            return { x: segment.x, y: segment.y, dir: (from.dir + 2) % 4 };
        });
        // O corpo fica atrás da cabeça nova: não pode virar para ele
        this.lastMovedDirection = this.segments[0].dir;
        this.direction = (old[n].dir + 2) % 4;
        this.queuedDirection = null;
        this.moveDelay = 0;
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

    public setSpeed(speed: number): void {
        this.speed = speed;
    }

    getSegments(): Segment[] {
        return this.segments;
    }
}