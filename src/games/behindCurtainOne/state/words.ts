/**
 * Curated, family-friendly local word bank for Behind Curtain One.
 * Common nouns and concepts that are guessable from single-word clues.
 * No network required. Words are stored in uppercase for marquee display.
 */
export const WORD_BANK: readonly string[] = [
  // Animals
  'ELEPHANT', 'PENGUIN', 'GIRAFFE', 'KANGAROO', 'OCTOPUS', 'DOLPHIN', 'BUTTERFLY', 'SQUIRREL',
  'TURTLE', 'OWL', 'SPIDER', 'CAMEL', 'ZEBRA', 'PARROT', 'SHARK', 'LOBSTER', 'RABBIT', 'HORSE',
  'BEE', 'FROG', 'LION', 'MONKEY', 'PEACOCK', 'SNAIL', 'WHALE', 'BAT', 'FLAMINGO', 'PUPPY',
  // Food & drink
  'PIZZA', 'PANCAKE', 'POPCORN', 'BANANA', 'PINEAPPLE', 'SANDWICH', 'CHOCOLATE', 'SPAGHETTI',
  'CHEESE', 'COOKIE', 'LEMONADE', 'WATERMELON', 'PRETZEL', 'TACO', 'CEREAL', 'HONEY', 'PICKLE',
  'MUFFIN', 'COFFEE', 'SOUP', 'BURGER', 'DONUT', 'PEANUT', 'CARROT', 'CUPCAKE', 'MILKSHAKE',
  'STRAWBERRY', 'TOAST', 'PUMPKIN', 'SUSHI',
  // Household & everyday objects
  'UMBRELLA', 'TOOTHBRUSH', 'PILLOW', 'MIRROR', 'CANDLE', 'LADDER', 'BLANKET', 'SCISSORS',
  'TELEPHONE', 'CLOCK', 'KEY', 'BACKPACK', 'WALLET', 'GLASSES', 'BALLOON', 'SOAP', 'TOWEL',
  'BROOM', 'BUCKET', 'HAMMER', 'MAGNET', 'NEWSPAPER', 'ENVELOPE', 'PENCIL', 'CALENDAR',
  'REFRIGERATOR', 'TELEVISION', 'BATHTUB', 'COUCH', 'DOORBELL', 'LIGHTBULB', 'KITE', 'TEAPOT',
  'SUITCASE', 'CAMERA', 'GUITAR', 'PIANO', 'DRUM', 'TRUMPET', 'VIOLIN', 'HAT', 'SOCK', 'BOOT',
  'SWEATER', 'NECKLACE', 'CROWN', 'RING', 'BELT', 'GLOVE', 'ZIPPER', 'BUTTON',
  // Places
  'LIBRARY', 'HOSPITAL', 'AIRPORT', 'BEACH', 'CASTLE', 'DESERT', 'JUNGLE', 'VOLCANO', 'ISLAND',
  'MUSEUM', 'BAKERY', 'FARM', 'CIRCUS', 'ZOO', 'STADIUM', 'LIGHTHOUSE', 'IGLOO', 'CAVE',
  'BRIDGE', 'SCHOOL', 'THEATER', 'GARDEN', 'KITCHEN', 'ATTIC', 'MOUNTAIN', 'WATERFALL', 'PARK',
  'RESTAURANT', 'SUPERMARKET', 'PLAYGROUND',
  // Transport
  'BICYCLE', 'HELICOPTER', 'SUBMARINE', 'ROCKET', 'TRAIN', 'SAILBOAT', 'TRACTOR', 'AMBULANCE',
  'SKATEBOARD', 'CANOE', 'ESCALATOR', 'ELEVATOR', 'SLED', 'TAXI', 'AIRPLANE', 'MOTORCYCLE',
  // Nature & weather
  'RAINBOW', 'THUNDER', 'SNOWMAN', 'TORNADO', 'SUNFLOWER', 'CACTUS', 'MOON', 'STAR', 'OCEAN',
  'FOREST', 'LIGHTNING', 'ICEBERG', 'SEASHELL', 'TREE', 'CLOUD', 'SUNSET', 'PUDDLE', 'ACORN',
  'MUSHROOM', 'ROSE', 'PLANET', 'COMET', 'FOG', 'AVALANCHE',
  // People & roles
  'PIRATE', 'ASTRONAUT', 'WIZARD', 'DETECTIVE', 'FIREFIGHTER', 'CHEF', 'DENTIST', 'COWBOY',
  'MERMAID', 'KNIGHT', 'CLOWN', 'NINJA', 'PRINCESS', 'ROBOT', 'GHOST', 'VAMPIRE', 'DRAGON',
  'SUPERHERO', 'MAGICIAN', 'FARMER', 'LIFEGUARD', 'MAIL CARRIER', 'TEACHER', 'REFEREE',
  'GRANDMA', 'BABY', 'SANTA', 'UNICORN', 'GIANT', 'ZOMBIE',
  // Activities, events & concepts
  'BIRTHDAY', 'WEDDING', 'VACATION', 'PICNIC', 'CAMPING', 'HOMEWORK', 'BEDTIME', 'BREAKFAST',
  'HOLIDAY', 'PARADE', 'FIREWORKS', 'CONCERT', 'MARATHON', 'KARAOKE', 'DANCING', 'SWIMMING',
  'FISHING', 'SNORING', 'HICCUPS', 'SNEEZE', 'TICKLE', 'HUG', 'SECRET', 'MYSTERY', 'TREASURE',
  'DREAM', 'NIGHTMARE', 'MAGIC', 'GRAVITY', 'ECHO', 'SHADOW', 'MUSIC', 'LAUGHTER', 'FRIENDSHIP',
  'WINTER', 'SUMMER', 'MIDNIGHT', 'WEEKEND', 'ALARM', 'APPLAUSE', 'TRAFFIC',
  // Games, sports & fun
  'BASKETBALL', 'SOCCER', 'BOWLING', 'CHESS', 'PUZZLE', 'YO-YO', 'TRAMPOLINE', 'SWING',
  'HOPSCOTCH', 'DOMINO', 'MARBLE', 'TROPHY', 'MEDAL', 'GOLF', 'TENNIS', 'SURFING', 'SKIING',
  'CARNIVAL', 'ROLLERCOASTER', 'SANDCASTLE', 'TEDDY BEAR', 'BUBBLE', 'CRAYON', 'JIGSAW',
  // Misc
  'MAP', 'COMPASS', 'TELESCOPE', 'MICROSCOPE', 'ANCHOR', 'PARACHUTE', 'TENT', 'LANTERN',
  'FLASHLIGHT', 'BATTERY', 'COMPUTER', 'PASSPORT', 'TICKET', 'POSTCARD', 'STAMP', 'COIN',
  'PIGGY BANK', 'SPOTLIGHT', 'MICROPHONE', 'CURTAIN', 'CROSSWORD', 'TIME MACHINE', 'ROBE',
  'HAMMOCK', 'FOUNTAIN', 'STATUE', 'PYRAMID', 'WINDMILL', 'SCARECROW', 'TOOTHPASTE',
];

export interface WordPick {
  word: string;
  usedWords: string[];
}

/**
 * Pick a random word that has not been used in this match.
 * When every word in the bank has been used, the used list resets
 * (avoiding an immediate repeat of the most recent word when possible).
 * `rand` must be a number in [0, 1).
 */
export function pickWord(bank: readonly string[], usedWords: readonly string[], rand: number): WordPick {
  if (bank.length === 0) throw new Error('Word bank is empty');
  const used = new Set(usedWords);
  let available = bank.filter((w) => !used.has(w));
  let nextUsed = [...usedWords];
  if (available.length === 0) {
    const last = usedWords[usedWords.length - 1];
    available = bank.length > 1 ? bank.filter((w) => w !== last) : [...bank];
    nextUsed = [];
  }
  const r = Number.isFinite(rand) ? Math.min(Math.max(rand, 0), 0.999999999) : 0;
  const word = available[Math.floor(r * available.length)];
  return { word, usedWords: [...nextUsed, word] };
}
