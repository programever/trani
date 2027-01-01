// Made by tools/make-voice.mjs. Do not edit by hand.
// Where each voice line is in voice.mp3: [start in seconds, length in seconds].
export const VOICE: Record<string, readonly [number, number]> = {
  "plank": [
    0.6,
    2.842
  ],
  "side": [
    3.892,
    3.855
  ],
  "deadbug": [
    8.197,
    3.818
  ],
  "birddog": [
    12.465,
    3.955
  ],
  "bridge": [
    16.87,
    2.867
  ],
  "bandbridge": [
    20.187,
    3.405
  ],
  "planklift": [
    24.042,
    3.017
  ],
  "sidelift": [
    27.509,
    4.243
  ],
  "onebridge": [
    32.202,
    4.486
  ],
  "n1": [
    37.138,
    1.343
  ],
  "n2": [
    38.931,
    1.417
  ],
  "n3": [
    40.798,
    1.418
  ],
  "n4": [
    42.666,
    1.405
  ],
  "n5": [
    44.521,
    1.405
  ],
  "n6": [
    46.376,
    1.405
  ],
  "n7": [
    48.231,
    1.48
  ],
  "n8": [
    50.161,
    1.392
  ],
  "n9": [
    52.003,
    1.355
  ],
  "n10": [
    53.808,
    1.43
  ],
  "n11": [
    55.688,
    1.618
  ],
  "n12": [
    57.756,
    1.68
  ],
  "n13": [
    59.886,
    1.655
  ],
  "n14": [
    61.991,
    1.655
  ],
  "n15": [
    64.096,
    1.68
  ],
  "n16": [
    66.226,
    1.655
  ],
  "n17": [
    68.331,
    1.692
  ],
  "n18": [
    70.473,
    1.68
  ],
  "n19": [
    72.603,
    1.655
  ],
  "n20": [
    74.708,
    1.643
  ],
  "go": [
    76.801,
    1.592
  ],
  "ten": [
    78.843,
    1.93
  ],
  "switch": [
    81.223,
    2.593
  ],
  "done": [
    84.266,
    2.484
  ]
};

/** The text the sound was made from. The tests check it still matches VOICE_LINES in guide.ts. */
export const VOICE_TEXT: Record<string, string> = {
  "plank": "Plank thẳng, vào tư thế.",
  "side": "Plank nghiêng, bên trái trước, vào tư thế.",
  "deadbug": "Dead Bug, đổi bên mỗi lần, vào tư thế.",
  "birddog": "Bird Dog, đổi bên mỗi lần, vào tư thế.",
  "bridge": "Glute Bridge, vào tư thế.",
  "bandbridge": "Glute Bridge với dây, vào tư thế.",
  "planklift": "Plank nhấc chân, vào tư thế.",
  "sidelift": "Plank nghiêng nhấc chân, bên trái trước, vào tư thế.",
  "onebridge": "Glute Bridge một chân, đổi bên mỗi lần, vào tư thế.",
  "n1": "Một.",
  "n2": "Hai.",
  "n3": "Ba.",
  "n4": "Bốn.",
  "n5": "Năm.",
  "n6": "Sáu.",
  "n7": "Bảy.",
  "n8": "Tám.",
  "n9": "Chín.",
  "n10": "Mười.",
  "n11": "Mười một.",
  "n12": "Mười hai.",
  "n13": "Mười ba.",
  "n14": "Mười bốn.",
  "n15": "Mười lăm.",
  "n16": "Mười sáu.",
  "n17": "Mười bảy.",
  "n18": "Mười tám.",
  "n19": "Mười chín.",
  "n20": "Hai mươi.",
  "go": "Bắt đầu!",
  "ten": "Còn mười giây.",
  "switch": "Đổi bên, bên phải.",
  "done": "Xong hiệp, nghỉ đi."
};
