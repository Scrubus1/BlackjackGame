const SUITS = ["♠","♥","♦","♣"];
const RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

class Card {
	constructor(rank, suit) {
		this.rank = rank;
		this.suit = suit;
	}

	get label() {
		return `${this.rank}${this.suit}`;
	}

	get baseValue() {
		if (this.rank === "A") return 11;
		if (["J","Q","K"].includes(this.rank)) return 10;
		return Number(this.rank);
	}

	get isRed() {
		if (this.suit == "♦" || this.suit == "♥") return true;
	}
}

class Deck {
	constructor() {
		this.cards = [];
		this.build();
	}

	build() {
		this.cards = [];
		for (const s of SUITS)
			for (const r of RANKS)
				this.cards.push(new Card(r, s));
	}

	shuffle() {
		const n = this.cards.length;
		const rand = max => Math.floor(Math.random() * max);

		// fisher-yates shuffle
		for (let i = n - 1; i > 0; i--) {
			const j = rand(i + 1);
			[this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
		}
	}

	draw() {
		return this.cards.pop();
	}
}

class Hand {
	constructor() {
		this.cards = [];
	}

	add(card) {
		this.cards.push(card);
	}

	clear() {
		this.cards.length = 0;
	}

	value() {
		let total = 0;
		let aces = 0;

		for (const c of this.cards) {
			total += c.baseValue;
			if (c.rank === "A") aces++;
		}

		while (total > 21 && aces > 0) {
			total -= 10;
			aces--;
		}

		return total;
	}

	isBlackjack() {
		return this.cards.length === 2 && this.value() === 21;
	}
}

// display elements
const dealerEl = document.querySelector("#dealer");
const playerEl = document.querySelector("#player");
const dealerScore = document.querySelector("#dealer-score");
const playerScore = document.querySelector("#player-score");
const message = document.querySelector("#message");

// control elements
const btnDeal = document.querySelector("#deal");
const btnHit = document.querySelector("#hit");
const btnStand = document.querySelector("#stand");
const btnReset = document.querySelector("#reset");

// create card DOM element
function makeCard(card, hidden = false) {
	const el = document.createElement("div");
	el.className = hidden ? "card hidden" : "card";

	if (!hidden) {
		el.textContent = card.label;
		el.style.color = card.isRed == true ? "red" : "black"
	}
	
	return el;
}

class Game {
	constructor() {
		this.deck = new Deck();
		this.player = new Hand();
		this.dealer = new Hand();
		this.holeIndex = null;
		this.inRound = false;
	}

	start() {
		this.deck.build();
		this.deck.shuffle();

		this.player.clear();
		this.dealer.clear();

		this.inRound = true;

		this.player.add(this.deck.draw());
		this.dealer.add(this.deck.draw());
		this.player.add(this.deck.draw());
		this.dealer.add(this.deck.draw());

		this.holeIndex = 1;

		render();

		// resolve natural blackjacks immediately
		if (this.player.isBlackjack() || this.dealer.isBlackjack()) {
			this.reveal();

			if (this.player.isBlackjack() && this.dealer.isBlackjack())
				finish("Push - both blackjack");
			else if (this.player.isBlackjack())
				finish("Player blackjack - Player wins");
			else
				finish("Dealer blackjack - Player loses");

			return;
		}

		message.textContent = "Player's move";
		btnHit.disabled = false;
		btnStand.disabled = false;
		btnDeal.disabled = true;
	}

	hit() {
		if (!this.inRound) return;

		this.player.add(this.deck.draw());
		render();

		const pv = this.player.value();

		if (pv > 21) {
			this.reveal();
			finish("Player busts - Player loses");
			return;
		}

		// auto-resolve when player hits exactly 21
		if (pv === 21) {
			this.stand();
			return;
		}
	}

	stand() {
		if (!this.inRound) return;

		this.reveal();

		// dealer hits until 17+
		while (this.dealer.value() < 17) {
			this.dealer.add(this.deck.draw());
			render();
		}

		const pv = this.player.value();
		const dv = this.dealer.value();

		if (dv > 21) finish("Dealer busts - Player wins");
		else if (pv > dv) finish("Player wins");
		else if (pv < dv) finish("Player loses");
		else finish("Push - tie");
	}

	reveal() {
		this.holeIndex = null;
		render();
	}
}

let game = new Game();

function render() {
	dealerEl.innerHTML = "";
	playerEl.innerHTML = "";

	game.dealer.cards.forEach((c, i) => {
		const hidden = (game.holeIndex === i && game.inRound);
		dealerEl.appendChild(makeCard(c, hidden));
	});

	game.player.cards.forEach(c => {
		playerEl.appendChild(makeCard(c, false));
	});

	dealerScore.textContent =
		(game.holeIndex !== null && game.inRound)
			? `Dealer: ${game.dealer.cards[0].baseValue}`
			: `Dealer: ${game.dealer.value()}`;

	playerScore.textContent = `Player: ${game.player.value()}`;
}

function finish(text) {
	game.inRound = false;

	message.textContent = text;

	btnHit.disabled = true;
	btnStand.disabled = true;
	btnDeal.disabled = false;
	btnReset.disabled = false;
}

btnDeal.addEventListener("click", () => game.start());
btnHit.addEventListener("click", () => game.hit());
btnStand.addEventListener("click", () => game.stand());
btnReset.addEventListener("click", () => {
	game = new Game();
	message.textContent = "Click DEAL to begin";
	btnDeal.disabled = false;
	btnHit.disabled = true;
	btnStand.disabled = true;
	btnReset.disabled = true;
	render();
});

render();