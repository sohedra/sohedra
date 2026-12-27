// How Lynx compares texts for a filter, since it has no Intl, and its engine on Android neither
// `normalize` nor `\p{…}` in a pattern: letter by letter, up to the first difference.
import type { Collator, CollatorOptions } from "@sohedra/primitives-core/foundation/kernel";

/** The Latin, Greek and Cyrillic letters `Intl.Collator` takes for the first one of their group. */
const ACCENTED =
	"aàáâãäåāăąǎǟǡǻȁȃȧḁạảấầẩẫậắằẳẵặ bḃḅḇ cçćĉċčḉ dðďđḋḍḏḑḓ eèéêëēĕėęěȅȇȩḕḗḙḛḝẹẻẽếềểễệ fḟ gĝğġģǧǵḡ " +
	"hĥħȟḣḥḧḩḫẖ iìíîïĩīĭįǐȉȋḭḯỉị jĵǰ kķǩḱḳḵ lĺļľŀłḷḹḻḽ mḿṁṃ nñńņňǹṅṇṉṋ oòóôõöøōŏőơǒǫǭǿȍȏȫȭȯȱṍṏṑṓọỏốồổỗộớờởỡợ " +
	"pṕṗ rŕŗřȑȓṙṛṝṟ sśŝşšſșṡṣṥṧṩẛ tţťțṫṭṯṱẗ uùúûüũūŭůűųưǔǖǘǚǜȕȗṳṵṷṹṻụủứừửữự vṽṿ wŵẁẃẅẇẉẘ xẋẍ yýÿŷȳẏẙỳỵỷỹ " +
	"zźżžẑẓẕ αάἀἁἂἃἄἅἆἇὰάᾀᾁᾂᾃᾄᾅᾆᾇᾰᾱᾲᾳᾴᾶᾷ βϐ εέϵἐἑἒἓἔἕὲέ ηήἠἡἢἣἤἥἦἧὴήᾐᾑᾒᾓᾔᾕᾖᾗῂῃῄῆῇ θϑ ιͺΐίϊἰἱἲἳἴἵἶἷὶίιῐῑῒΐῖῗ κϰ " +
	"οόὀὁὂὃὄὅὸό πϖ ρϱῤῥ σςϲ υΰϋύϒϓϔὐὑὒὓὔὕὖὗὺύῠῡῢΰῦῧ φϕ ωώὠὡὢὣὤὥὦὧὼώᾠᾡᾢᾣᾤᾥᾦᾧῲῳῴῶῷ " +
	"аӑӓ гѓґ еѐёӗ жӂӝ зӟ иѝӣӥ кќ оӧ уўӯӱӳ чӵ ыӹ эӭ";

const LETTERS: ReadonlyMap<string, string> = new Map(
	ACCENTED.split(" ").flatMap(([letter = "", ...accented]) =>
		accented.map((each) => [each, letter] as const),
	),
);

/** The spaces and punctuation `Intl.Collator` leaves out, by their first and last code. */
const PUNCTUATION: readonly (readonly [number, number])[] = [
	[0x00, 0x23],
	[0x25, 0x2a],
	[0x2c, 0x2f],
	[0x3a, 0x3b],
	[0x3f, 0x40],
	[0x5b, 0x5d],
	[0x5f, 0x5f],
	[0x7b, 0x7b],
	[0x7d, 0x7d],
	[0x7f, 0xa1],
	[0xa7, 0xa7],
	[0xab, 0xab],
	[0xad, 0xad],
	[0xb6, 0xb7],
	[0xbb, 0xbb],
	[0xbf, 0xbf],
	[0x2000, 0x2043],
	[0x2045, 0x2051],
	[0x2053, 0x2064],
	[0x3000, 0x3003],
	[0x3008, 0x3011],
	[0x3014, 0x301f],
];
const isPunctuation = (code: number) =>
	PUNCTUATION.some(([first, last]) => code >= first && code <= last);

/** An accent of its own, after its letter. */
const isMark = (code: number) => code >= 0x300 && code <= 0x36f;

/**
 * Compares texts as `Intl.Collator` does for `sensitivity` and `ignorePunctuation`, in no language's own
 * order: letters differ by their code. It is for finding a text, not for sorting.
 */
export function searchCollator({ sensitivity, ignorePunctuation }: CollatorOptions = {}): Collator {
	const ignoresCase = sensitivity === "base" || sensitivity === "accent";
	const ignoresAccents = sensitivity === "base" || sensitivity === "case";

	/** Where the next letter that counts is in `text`, from `at` on. */
	function nextLetter(text: string, at: number): number {
		let next = at;
		while (next < text.length) {
			const code = text.charCodeAt(next);
			const isLeftOut =
				(ignoresAccents && isMark(code)) || (ignorePunctuation === true && isPunctuation(code));
			if (!isLeftOut) break;
			next += 1;
		}
		return next;
	}
	function letterAt(text: string, at: number): string {
		const given = text.charAt(at);
		// A plain small letter, as most are, is itself.
		if (given >= "a" && given <= "z") return given;
		const small = given.toLowerCase().charAt(0);
		const plain = ignoresAccents ? (LETTERS.get(small) ?? small) : small;
		return ignoresCase || given === small ? plain : plain.toUpperCase();
	}

	return {
		compare(a, b) {
			let inA = nextLetter(a, 0);
			let inB = nextLetter(b, 0);
			while (inA < a.length && inB < b.length) {
				const [letterA, letterB] = [letterAt(a, inA), letterAt(b, inB)];
				if (letterA !== letterB) return letterA < letterB ? -1 : 1;
				inA = nextLetter(a, inA + 1);
				inB = nextLetter(b, inB + 1);
			}
			return Number(inA < a.length) - Number(inB < b.length);
		},
	};
}
