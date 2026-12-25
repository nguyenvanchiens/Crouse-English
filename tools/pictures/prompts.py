"""
What each picture of the site was asked for (an image generator that takes a sentence; here Meta AI, in its chat,
and for the last two sheets of words Gemini, with an older sheet sent along), so
that one more can be asked for in the same words. paint.py turns them into a script for the browser, cut.py makes the
files of the site out of what comes back.
"""

from words import AGAIN, WORDS

MASCOT = (
    "Create an image of the same buffalo calf mascot {pose}. Keep exactly the same character, same colours, same thick dark navy "
    "outlines, same orange scarf, same proportions. Full body, centred, plain solid white background, no text, no letters, no other objects. Square."
)
MASCOTS = {
    "listen": "listening to a conversation: wearing big sun-yellow over-ear headphones, eyes closed with a peaceful happy smile, one hoof touching the headphone, two small navy sound waves beside the head, no book",
    "chat": "talking to a friend: standing, nothing on its head and no headphones, mouth open in a friendly smile, eyes open, one arm raised to the side with a plain hoof of two toes like its feet as if explaining something, hooves only, no fingers, no thumb, one big sun-yellow speech bubble with three big navy dots, as big as its muzzle, high up beside its head with a clear gap between the bubble and the ear, no book",
    "write": "writing: sitting on the ground, holding a big sun-yellow pencil in one hoof and an open white notebook with blank pages on its lap, looking down at the page with a small concentrated smile",
    "cards": "holding up two white flash cards, one in each hoof: one card shows a red apple, the other shows a small yellow sun, eyes open, happy smile, no book",
    "read": "reading: sitting on the ground with an open sun-yellow book in both hooves, big round wide-open eyes, not half closed, with the pupils looking down at the pages, calm curious smile",
    "flag": "standing proudly on top of a small round green hill, planting a tall sun-yellow flag with one navy star on it, the other hoof on its hip, big happy smile, no book",
    "cap": "graduating: wearing a navy graduation cap with a yellow tassel, holding up a rolled white certificate with an orange ribbon, eyes closed in a big happy smile, no book",
    "puzzled": "sitting on the ground, puzzled: one hoof holds up a big sun-yellow electric plug with two metal prongs, out to the side away from its body, the thick yellow cable hangs down from the plug to the ground, the other hoof scratches its head, eyes looking at the plug, one eyebrow up, small worried mouth, no book",
    "build": "building: sitting on the ground beside a small wall of five big plain toy bricks, blue, orange and green ones, that reaches up to its chest, both hooves hold one more big sun-yellow brick just above the wall, eyes looking at the brick, small concentrated smile, hooves only, no fingers, no book",
}
LEVELS = {
    "a1": "taking its first steps on a trip: walking to the right with a small sun-yellow backpack on its back, one hoof waving, big hopeful smile, no book",
    "a2": "riding a small red scooter to the market, wearing a plain smooth round yellow helmet that hides all of its hair, only its horns and ears stick out, its two front hooves, plain and round with two toes and no fingers, rest on the two ends of the handlebar, a shopping bag with bread and carrots hanging from the handlebar, happy smile, no book",
    "b1": "travelling: walking and pulling a big green suitcase on wheels behind it by a long handle, the suitcase is as high as its chest and stands clear of its body and its tail, sunglasses pushed up on its forehead, a small plain blue passport in the other raised hoof, confident smile",
    "b2": "at work: wearing a small navy tie under the orange scarf, one arm holds an open silver laptop with its screen turned to us and only three simple rising bars in green, yellow and red on the screen, the other arm is raised with an open two-toed hoof as if explaining a plan, hooves only, no fingers, confident smile, no book",
    "c1": "giving a speech: standing right behind a small wooden speaker's stand that is seen from the front in the middle of the picture and comes up to its chest, a microphone on the stand, mouth open in a proud smile as if speaking, one arm raised to the side with a plain hoof of two toes like its feet, clear of the ear, the other hoof resting on top of the stand, hooves only, no fingers, no thumb, no fist, no book",
    "ipa": "practising sounds in front of a mirror: turned half to the right, one arm stretched out to the right and holding up a big round hand mirror with a sun-yellow frame and handle, level with its face and away from its body, looking into the mirror with the mouth wide open in a round shape saying ah, three curved navy sound waves in the white space between its mouth and the mirror, the other hoof on its tummy, hooves only, no fingers, no book",
}

SCENE = (
    "Create an image: {scene} Style: flat cartoon illustration, friendly and simple, like a cheerful language app: thick dark navy "
    "outlines, solid colours with one soft shadow tone, palette of sky blue, sun yellow, tangerine orange, leaf green, soft purple and cream. "
    "Adults with simple friendly faces and correct hands. Clean, uncluttered background, no clocks. Absolutely no text, letters, numbers, logos or "
    "writing anywhere, no speech bubbles. Wide 16:9 landscape, the people in the middle of the picture, seen from the knees up."
)
SCENES = {
    "chao-hoi-va-gioi-thieu": "the first evening of an English club. A friendly British male teacher with ginger hair and a green cardigan shakes hands with a young Vietnamese woman with long black hair in a yellow top; a young Vietnamese man in a casual blue T-shirt stands beside her and smiles. Behind them a bookshelf and a few empty chairs.",
    "gia-dinh-va-do-vat": "the first day in a new office. A young Vietnamese woman in an orange blouse and a British man with brown hair and a light-blue shirt stand behind his new white desk; she points down at the desk with her open hand, he looks at it, both smile. On the desk there is only a computer screen with a keyboard, the rest of the desk is empty, a purple chair beside it. Nobody carries a bag. A bright office with plain walls, a plant and a big window. A little space above their heads, the room fills the whole picture.",
    "gia-dinh-cua-toi": "lunch break in an office kitchen. A Vietnamese woman with shoulder-length black hair holds up her phone to show a photo to her blonde Australian colleague, they sit side by side at a table and smile. The phone's screen is turned away from us. On the table only two closed lunch boxes and two glasses of water.",
    "so-tuoi-va-so-dien-thoai": "the front desk of a modern gym. A smiling young woman receptionist in a purple polo shirt behind the counter with a tablet, and a Vietnamese man in grey sports clothes with a gym bag on his shoulder. Treadmills and dumbbells behind them.",
    "nghe-nghiep-va-quoc-tich": "the coffee break of a conference. A Japanese man in a navy suit and a Vietnamese woman in a yellow blazer, both wearing blank white name badges on a cord, greet each other with a friendly smile. High round tables and large windows behind them, nobody else in the room. A little space above their heads, the room fills the whole picture.",
    "danh-van-ten-va-dien-mau-don": "an evening at the reception desk of a city hotel. A smiling woman receptionist in a dark red uniform stands behind the counter; a Vietnamese man with short black hair, a light-blue shirt, dark trousers and brown shoes stands in front of it and writes on a blank sheet of paper with a pen, a small suitcase beside him. Warm lamps, a night window, a small bell on the counter. A little space above their heads, the room fills the whole picture.",
    "mot-ngay-cua-toi": "lunch break in an office. An American man with light-brown hair and a short beard in an orange sweater and a young Vietnamese woman with a ponytail in a green blouse sit at a table and chat happily. On the table only two lunch boxes with rice and vegetables and two glasses of water, no cups. Plants and a window behind them. Plenty of free space above their heads.",
    "thoi-gian-va-lich-hen": "a phone call, shown in two halves with a soft diagonal line between them. On the left a Vietnamese man in a white shirt talks on his phone at an office desk; on the right a smiling woman receptionist in a mint-green uniform talks on the phone in a dental clinic, with a big model tooth on her desk. The walls are plain, with no shapes and no pictures on them.",
    "so-thich": "lunch in a company canteen. A young Vietnamese man with glasses and a blue sweater and an Australian woman with wavy red hair and a purple cardigan eat together at a table, plates of rice and salad in front of them, both laugh. Plenty of free space above their heads.",
    "hoi-dap-hang-ngay": "a morning in the lift of an apartment building. A British man with blond hair and a grey jacket and a Vietnamese man in a light-blue shirt with a backpack stand side by side and greet each other with a smile. Metal lift walls with plain round buttons. Plenty of free space above their heads.",
    "moi-ru-va-dap-loi": "lunch break at work. A young Vietnamese man in a green shirt holds up his phone and invites a British woman with a blonde bob and a red dress to the cinema; she looks interested. On the phone's screen a simple film clapperboard. An office lounge with a sofa and a plant behind them. A little space above their heads, the room fills the whole picture.",
    "noi-y-va-ly-do": "a morning at the office door. A young Vietnamese woman in a purple jacket hurries in with her bag, a little out of breath, with an apologetic smile; a tall British man in a green sweater looks up from his desk with a friendly face. Plain walls without windows, a bookshelf and a plant. A little space above their heads, the room fills the whole picture.",
    "do-an-va-goi-mon": "a small noodle restaurant in Hanoi. A British woman tourist with a sun hat and light-brown hair sits at a wooden table and holds a plain menu; a young Vietnamese waiter in a white shirt and an orange apron stands beside her with a small notepad. Behind them a big steaming pot, lanterns and small stools. Nothing on the table but chopsticks in a holder. A little space above their heads, the room fills the whole picture.",
    "mua-sam-va-mau-sac": "a bright clothes shop. A Vietnamese woman with a small travel bag looks at a rack of shirts in many colours; a young male shop assistant in a grey vest helps her with a smile and points along the rack with his open hand. They hold no clothes in their hands. A big mirror and folded clothes on shelves behind them. A little space above their heads, the room fills the whole picture.",
    "toi-co-the": "a job interview in a hotel lobby. A young Vietnamese woman in a white blouse with tied-back hair sits at a small table and speaks with a hopeful smile; across from her a middle-aged Australian man in a dark suit, the hotel manager, listens with a folder in his hands. A palm plant and big windows behind them. A little space above their heads, the room fills the whole picture.",
    "mo-ta-nguoi": "the arrivals hall of an airport. A young Vietnamese man in a blue shirt stands in the middle, talks on his phone, holds a blank white card in his other hand and looks around as if he is searching for someone. He is alone, there is nobody else and no luggage in the hall. Behind him large windows and outside a plain white plane without any emblem. Some space above his head, the hall fills the whole picture.",
    "nho-giup-va-khi-khong-khoe": "a small pharmacy in London. A kind woman pharmacist in a white coat stands behind the counter; a Vietnamese man in a brown coat, who looks pale and tired, stands in front of it with his hands on the counter. Shelves with plain coloured boxes and bottles, a red double-decker bus seen through the window. A little space above their heads, the room fills the whole picture.",
    "nha-va-noi-chon": "a landlady shows a flat to rent. A bright living room with a big purple sofa and a plant. A smiling Vietnamese woman in a yellow dress stands beside the open door and shows the room with her open hand; next to her a Canadian man with a brown beard, a checked shirt and a backpack looks at the sofa with interest. Plain walls without pictures. A little space above their heads, the room fills the whole picture.",
    "thanh-pho-cua-toi": "beside Hoan Kiem lake in Hanoi, with the little stone Turtle Tower in the water and green trees. A British woman tourist with a backpack and a folded map asks a young Vietnamese man in an orange polo shirt the way; he points along the street with a friendly smile. A little space above their heads.",
    "dang-lam-gi": "a phone call on a rainy evening, shown in two halves with a soft diagonal line between them. On the left a Vietnamese woman in an orange sweater talks on her phone close beside a window with raindrops, nothing else around her; on the right a British woman with curly brown hair and a green apron talks on her phone in front of a plain warm wall with a lamp and a plant. Both smile. A little space above their heads.",
    "mua-ve-va-di-lai": "the ticket window of a small English railway station. A friendly older man in a navy uniform and a plain navy cap without any badge sits behind the glass; a young Vietnamese woman with a yellow backpack and a red scarf stands in front of it. The counter between them is empty, no papers and no books on it. Behind her a green train waits at the platform. A little space above their heads, the station fills the whole picture.",
    "cuoi-tuan-vua-roi": "Monday morning in an office. An American man with light-brown hair and a short beard in a blue sweater, who looks a little tired, and a cheerful Vietnamese woman with a ponytail in a yellow blouse stand beside a coffee machine and chat, each holds one mug. Nothing else on the counter. Sunlight through the window, a plant. Some space above their heads, the room fills the whole picture.",
    # the course A2
    "hom-qua-ban-lam-gi": "Monday morning in an office. A tall Australian man with short blond hair and an orange polo shirt and a young Vietnamese woman with long black hair in a sky-blue blouse stand and chat beside a window; she holds up her phone to show him a photo, the phone's screen is turned away from us, both smile. Behind them one desk with a closed laptop and a plant. A little space above their heads, the room fills the whole picture.",
    "ky-nghi-cua-toi": "the first working day after a holiday, in an office. A smiling Vietnamese woman with a light tan, shoulder-length wavy black hair and a yellow dress gives a small box tied with a red ribbon to an American man with dark skin, short black hair and a green sweater, who looks happily surprised. A branch of pink peach blossom in a vase stands on the desk behind them. A little space above their heads, the room fills the whole picture.",
    "ngay-xua-toi-tung": "an evening visit in a cosy living room. A young Vietnamese woman with long black hair in a green sweater and a British man with curly red hair in a cream shirt sit side by side on a purple sofa and look at a big open photo album on her lap; on its page one plain drawing of a little girl beside a bicycle. Both smile warmly. A lamp and a plant behind them. A little space above their heads, the room fills the whole picture.",
    "qua-khu-tiep-dien": "the morning after a storm, in an office. A British man with grey hair and a navy sweater tells a story with both arms wide open, a Vietnamese woman with a short black bob in an orange cardigan listens with big surprised eyes and a mug in her hand. Through the big window behind them a street tree with a broken branch and the last grey clouds with some sun. A little space above their heads, the room fills the whole picture.",
    "tieu-su": "lunch break in an office. A young Vietnamese woman with a black ponytail in a white blouse sits at her desk and holds a wooden picture frame in which we see an old Vietnamese man with white hair and glasses; a British man with curly red hair in a light-green shirt stands beside her, bends down a little and looks at the frame with interest. On the desk nothing but a plant. A little space above their heads, the room fills the whole picture.",
    "ke-hoach-cuoi-tuan": "Friday afternoon at the door of an office building, both ready to go home. A young Vietnamese man with a backpack and a yellow T-shirt invites a British woman with a long light-brown braid and a purple jacket to a picnic: he holds up a wicker picnic basket with a red checked cloth and she laughs. Green trees and a sunny sky behind them. Some space above their heads.",
    "du-doan-tuong-lai": "planning a trip in an office. A middle-aged Vietnamese man with short grey-black hair in a light-blue shirt and a Vietnamese woman with a short black bob and an orange blouse stand at a table and look at a big plain map with green islands in blue sea; she points at one island, he holds his chin and thinks. On the table only the map and a small toy boat. A little space above their heads, the room fills the whole picture.",
    "dieu-kien-loai-0-va-1": "lunch break in an office. An Australian woman with short blond hair in a red shirt holds up a thick blue winter jacket in front of her as if asking whether it is warm enough; a young Vietnamese man with a green sweater nods and shows one thumb up. On a chair beside her an open travel backpack with a woolly hat. Through the window behind them high green mountains with mist. A little space above their heads, the room fills the whole picture.",
    "loi-moi-va-de-nghi": "the entrance hall of an office. A smiling young Vietnamese woman with tied-back hair in a mint-green suit takes the heavy brown travel bag of an elderly Australian man with white hair and a dark-blue suit, who thanks her with a smile. Behind them a sofa, a small table with a tea pot and two cups, and a tall plant. A little space above their heads, the room fills the whole picture.",
    "goi-dien-thoai": "a phone call, shown in two halves with a soft diagonal line between them. On the left a smiling Vietnamese woman receptionist in a purple uniform talks on the phone behind a hotel desk with a small bell and writes on a blank note pad; on the right a young Vietnamese man in a yellow shirt talks on his phone in an office and bends his head a little as if he cannot hear well. Plain walls, no pictures on them. A little space above their heads.",
    "so-sanh-va-mua-sam": "a clothes stall in a busy covered market in Vietnam. A foreign man tourist with a light-brown beard, a straw hat and a small backpack tries on a black jacket and looks down at its sleeve; a cheerful Vietnamese woman, the seller, in a floral blouse holds out a blue jacket on a hanger beside him. Rows of colourful jackets hang behind them. A little space above their heads, the stall fills the whole picture.",
    "bao-nhieu": "planning an office party. A Vietnamese woman with a short black bob in a red blouse counts on her fingers, a British man with curly red hair in a blue shirt holds a plain blank list and a pencil; between them on the table some colourful paper hats, a few balloons and three bottles of orange juice. An empty big meeting room with chairs behind them. A little space above their heads, the room fills the whole picture.",
    "qua-va-khong-du": "a shoe shop. A Vietnamese woman with shoulder-length black hair and a purple dress sits on a small bench and tries to pull on a black shoe that is too tight, with a funny effort on her face; a young man, the seller, in a grey vest kneels beside her and holds a pair of white shoes. Shelves with colourful shoes behind them. A little space above their heads, the shop fills the whole picture.",
    "cua-ai": "an empty meeting room after a meeting. On the big table lie a yellow umbrella, a bunch of keys, a brown wallet and two phones, one white and one black, far apart from each other. A Vietnamese woman with a black bun and an orange blazer holds up the umbrella with a questioning look; an American man with dark skin, short black hair and a light-green shirt points at the keys and laughs. A little space above their heads, the room fills the whole picture.",
    "quick-hay-quickly": "a first motorbike lesson on a sunny Sunday afternoon in a wide empty car park. A foreign man with short ginger hair under a round blue helmet and a green T-shirt sits a little nervously on a small red motorbike and holds its handlebars with both hands; a Vietnamese woman with a black ponytail in a yellow shirt stands beside him, laughs and shows with both open palms: slowly. Trees and one low house with an awning behind them. A little space above their heads, the car park fills the whole picture.",
    "toi-cung-vay": "Monday morning in an office. An Australian man with light-brown hair and a beard in a purple shirt and a young Vietnamese woman with long black hair in a yellow cardigan sit on two chairs beside each other, both a little sleepy, and both yawn and laugh at the same time. Each holds one mug. A small toy dinosaur stands on the desk behind them. A little space above their heads, the room fills the whole picture.",
    "hoi-duong-va-di-lai": "the information desk of a Vietnamese railway station. A British man tourist with blond hair, a red backpack and an orange T-shirt stands in front of the desk and holds one small blank ticket; a friendly young Vietnamese woman in a sky-blue uniform behind the desk points with her open hand to a small foot bridge over the rails. Behind them a red and blue train waits. A little space above their heads, the station fills the whole picture.",
    "suc-khoe-va-loi-khuyen": "a modern pharmacy. A Vietnamese man with a blue scarf around his neck and a red nose touches his sore throat with one hand; across the counter a friendly older woman pharmacist with a grey bun, glasses and a white coat holds out a small brown bottle and a spoon. Shelves with plain coloured boxes behind her. A little space above their heads, the room fills the whole picture.",
    "da-phai-va-khong-the": "Monday morning in a small office kitchen. A British woman with a long light-brown braid in a green dress holds out a plate with one slice of birthday cake with a candle; a Vietnamese man with untidy black hair and a grey shirt, with tired eyes, puts one hand on his heart to say sorry and smiles. An open fridge behind them. A little space above their heads, the room fills the whole picture.",
    "ban-da-tung": "inside a small tour bus on the way to Ha Long bay. A young Vietnamese man, the tour guide, in a green polo shirt with a small plain flag in his hand turns around in the front seat and talks to a British woman with long red hair, a sun hat on her knees and a white shirt; both laugh. Through the big window blue sea with high green rocks. A little space above their heads, the bus fills the whole picture.",
    "vua-moi-da-chua": "getting ready for a meeting. A young Vietnamese woman with a ponytail and a sky-blue blouse holds a plain clipboard with a few green ticks and looks relieved; a Vietnamese man with short hair, a dark tie and a white shirt sets the last water glass on a long clean meeting table with empty chairs. A bright room with a big window and a plant. A little space above their heads, the room fills the whole picture.",
    # the course B1
    "ke-lai-mot-chuyen": "Monday morning in an office. A young Vietnamese woman with a high black ponytail and a red cardigan, a little tired, tells an exciting story and holds an invisible steering wheel with both hands; a tall British man with short dark hair and a grey sweater listens with wide open eyes and a mug in his hand. On the desk beside them a small toy car. Through the window behind them green hills and rain clouds. A little space above their heads, the room fills the whole picture.",
    "da-duoc-bao-lau": "a coffee break at a business meeting, in the bright lobby of a hotel. A Vietnamese woman with a neat black bun and a dark-green jacket and a British man with a short blond beard and a navy suit without a tie stand at a small round high table and chat, each with a cup of coffee, both smile. A few people far away behind them, tall plants. A little space above their heads, the room fills the whole picture.",
    "qua-khu-hoan-thanh": "an office, the first day after a business trip. A young Vietnamese man with short black hair and glasses, an orange shirt, stands beside a small blue travel suitcase, slaps his forehead with one hand and laughs at himself; in his other hand he holds up a small plain dark-green passport. A Vietnamese woman with shoulder-length brown hair and a purple blouse sits at her desk, turns to him and laughs with a hand before her mouth. A little space above their heads, the room fills the whole picture.",
    "would-va-used-to": "a balcony of an office in Hanoi at lunchtime. A young Vietnamese woman with two long black braids and a yellow dress talks and shows with one raised hand how a kite flies; a British man with short brown hair, freckles and a green shirt leans on the railing with a round motorbike helmet under his arm and smiles. Behind them the roofs and trees of the city and, high in the blue sky, one small red kite. A little space above their heads, the balcony fills the whole picture.",
    "hien-tai-hoan-thanh-tiep-dien": "an evening in a small cafe. A Vietnamese woman with short curly black hair and an orange sweater sits at a table with three empty coffee cups in front of her and an open book, crosses her arms and pretends to be angry; a Vietnamese man with untidy black hair, a rain jacket and a motorbike helmet in his hand has just come in, stands at the table, out of breath, and says sorry with his palms together. Warm lamps, a plant. A little space above their heads, the cafe fills the whole picture.",
    "tuong-lai-tiep-dien-hoan-thanh": "an office. A British man with grey hair at the sides, glasses and a dark-blue shirt with a tie, the director, holds an open blank diary and a pen; a young Vietnamese woman with a long straight black ponytail and a light-purple suit jacket stands in front of him beside a small red travel suitcase and holds up a thin folder. Both look at the diary and smile. A little space above their heads, the room fills the whole picture.",
    "dong-tu-theo-sau": "a cafe on a sunny weekend. A young Vietnamese man with short black hair, a small moustache and a red checked shirt sits with an open laptop, its back turned to us; a young Vietnamese woman with a short black bob, round glasses and a sky-blue dress sits across the corner of the table and holds a small plain red paper fan and a book, dreaming of a trip, a glass of iced tea before her. Both look happy. Green plants and a big window behind them. A little space above their heads, the cafe fills the whole picture.",
    "quy-dinh-va-muc-dich": "the first day in a software company. A friendly Vietnamese woman with a long black braid and a white blouse with a yellow scarf hands a plain blank name badge on a blue ribbon to a young British man with curly brown hair, a light beard and a green hoodie, who carries a closed laptop under his arm. Behind them a glass door with a small card reader and a row of desks. A little space above their heads, the room fills the whole picture.",
    "suy-doan-hien-tai": "a meeting room after a meeting. On the big empty table lies one pink phone that rings, with small shaking lines around it. A Vietnamese woman with long wavy black hair and a mustard-yellow blouse and a Vietnamese man with a short beard and a light-blue shirt stand behind the table, look down at the phone and wonder, she with a finger on her chin, he scratches his head. An open door to a corridor behind them. A little space above their heads, the room fills the whole picture.",
    "neu-thi": "a rooftop terrace of an office. A tanned Australian man with sun-bleached blond hair and a white T-shirt with orange stripes and a young Vietnamese man with short black hair and a sky-blue polo shirt sit side by side on a bench and dream with big smiles; the Australian spreads his arms as if showing a big house, the other one holds a big colourful beach ball. In the sky a bright sun and one small grey rain cloud. A little space above their heads, the terrace fills the whole picture.",
    "cong-viec-va-phong-van": "a meeting room after a day of job interviews. An elegant British woman with a grey bob, a red blazer and a pearl necklace and a Vietnamese man with short black hair, square glasses and a green sweater sit at a table; each holds up one sheet of paper with only a simple drawn portrait on it, she a young woman's, he a young man's, and they look at the two sheets, thinking. Two glasses of water on the table. A little space above their heads, the room fills the whole picture.",
    "bay-to-y-kien": "a team meeting in a small bright room. A man with dark skin, a shaved head, a short black beard and a purple shirt, the team leader, sits at the table with folded hands and listens; a Vietnamese woman with a chin-length black bob and a coral-orange blouse speaks and explains with one open hand, in her other hand a small wooden model of a house. A plain white board without any writing behind them. A little space above their heads, the room fills the whole picture.",
    "cau-hoi-duoi": "an office in the evening before a trip. An Australian woman with long blond hair in a loose bun and a turquoise shirt sits on the edge of a desk with a straw hat on her head and an open orange travel bag beside her; a Vietnamese man with neat black hair and a dark-red sweater holds up a yellow swimming ring and laughs. Through the window behind them a purple evening sky. A little space above their heads, the room fills the whole picture.",
    "cau-hoi-gian-tiep": "the reception desk of an elegant hotel. A Vietnamese woman guest with shoulder-length black hair, a beige coat and a small green suitcase stands in front of the desk and looks at a plain city map without any writing that the receptionist, a young man with neat black hair, a dark-red uniform jacket and a bow tie, holds open and points at. A lamp, a small golden bell and a vase of flowers on the desk. A little space above their heads, the room fills the whole picture.",
    "cau-tuong-thuat": "an office at noon. A British man with white hair, a white moustache and a brown suit has just come back, his coat over his arm, and listens; his assistant, a young Vietnamese woman with a black bun held by a pencil and a green dress, reads to him from a small blank notebook and counts on her fingers. Beside them on a small table an old grey printer with a thin line of smoke and a crumpled sheet of paper in it. A little space above their heads, the room fills the whole picture.",
    "tin-tuc-va-su-viec": "breakfast in the canteen of a company. A Vietnamese man with short black hair, glasses and an orange sweater holds a tablet, its back turned to us, and tells the news with a serious face; a British woman with short red hair and a sky-blue blouse listens, a spoon in her hand, worried. On the table two bowls of noodle soup and two glasses of juice. Big windows with trees behind them. A little space above their heads, the room fills the whole picture.",
    "bi-dong-moi-thi": "a big meeting room in the morning, made ready for guests. A Vietnamese woman with long black hair, a pink blazer and a plain blank clipboard checks the room; a young Vietnamese man with short black hair and a very crumpled white shirt with rolled-up sleeves stands on a small step ladder under a projector on the ceiling and shows one thumb up. A long table with neat chairs and a vase with yellow flowers behind them. A little space above their heads, the room fills the whole picture.",
    "menh-de-quan-he": "a street in the old quarter of Hanoi. A young Vietnamese man, the tour guide, with a green cap, a white T-shirt and a small backpack shows the way with his open hand; an Australian woman tourist with long brown hair, sunglasses on her head and a red summer dress looks at rolls of colourful silk in front of a shop, delighted. Beside the shop's door an old man with a white beard sits on a small stool and drinks tea. Old yellow houses with balconies and red lanterns behind them. A little space above their heads, the street fills the whole picture.",
    "myself-va-each-other": "a repair morning in the community hall of a neighbourhood. A tall elderly German man with grey curly hair, a leather apron, a checked shirt and one thumb in a white bandage sits at a work table beside a young Vietnamese woman with a black ponytail and a yellow T-shirt; she holds a screwdriver and proudly shows a small sky-blue table fan that turns, he claps his hands. On the table a few screws and a small lamp. Shelves with old radios behind them. A little space above their heads, the room fills the whole picture.",
    "so-sanh-nang-cao": "an evening at home in a small living room. A young Vietnamese married couple sits on a grey sofa: he, with short black hair and a mustard-yellow sweater, holds a small wooden model of a small house in his palm; she, with long black hair and a red blouse, holds a much bigger model of a big house with both arms. They look at each other's houses and think, smiling. A warm lamp, moving boxes and a plant behind them. A little space above their heads, the room fills the whole picture.",
    "cum-dong-tu-thong-dung": "a training room on a busy Monday morning. A Vietnamese woman with short black hair, a purple cardigan and rolled-up sleeves stands beside a printer with its lid open and holds up an empty ink bottle, annoyed; a Vietnamese man with a short beard and a light-green shirt talks on his phone and calms her with one open palm, smiling. Rows of empty chairs and a pile of lunch boxes on a table behind them. A little space above their heads, the room fills the whole picture.",
}

SHEET = (
    "Create an image: a sheet of exactly 9 separate icons in a 3 by 3 grid, evenly spaced, each icon alone and centred in its own cell with "
    "wide empty space around it, on a plain solid white background, no grid lines, no frames. Flat cartoon sticker style, thick dark navy "
    "outlines, solid bright colours with one soft shadow tone, palette of sky blue, sun yellow, tangerine orange, leaf green, soft purple, "
    "red and cream. Absolutely no text, letters or numbers. Row 1: {0}; {1}; {2}. Row 2: {3}; {4}; {5}. Row 3: {6}; {7}; {8}. Square."
)
# one icon for each lesson, course by course, then the five parts of a lesson, a chapter's review, a level's test
ICONS = {
    "tieng-anh-a1": [
        ("chao-hoi-va-gioi-thieu", "a waving hand"),
        ("gia-dinh-va-do-vat", "an open orange backpack with a notebook and a pencil sticking out"),
        ("gia-dinh-cua-toi", "a picture frame with a mother, a father and a child"),
        ("so-tuoi-va-so-dien-thoai", "a birthday cake with three candles"),
        ("nghe-nghiep-va-quoc-tich", "a brown briefcase in front of a globe"),
        ("danh-van-ten-va-dien-mau-don", "a clipboard with a blank form and a pen"),
        ("mot-ngay-cua-toi", "a yellow alarm clock with two bells and no numbers"),
        ("thoi-gian-va-lich-hen", "a wall calendar page with one square marked by a green tick"),
        ("so-thich", "an acoustic guitar with one music note"),
        ("hoi-dap-hang-ngay", "two overlapping speech bubbles, one yellow and one blue, with three dots inside"),
        ("moi-ru-va-dap-loi", "a red and white striped box of popcorn"),
        ("noi-y-va-ly-do", "two puzzle pieces joining, one orange and one blue"),
        ("do-an-va-goi-mon", "a steaming bowl of noodle soup with chopsticks"),
        ("mua-sam-va-mau-sac", "an orange T-shirt on a hanger"),
        ("toi-co-the", "a green bicycle"),
        ("mo-ta-nguoi", "the face of a smiling man with glasses and a short beard"),
        ("nho-giup-va-khi-khong-khoe", "a brown medicine bottle with a spoon and two pills"),
        ("nha-va-noi-chon", "a small house with a red roof and a yellow door. Every icon floats on pure white with no shadow under or behind it"),
        ("thanh-pho-cua-toi", "a folded map with a red location pin"),
        ("dang-lam-gi", "a ringing smartphone with small lines on both sides"),
        ("mua-ve-va-di-lai", "the front of a green train"),
        ("cuoi-tuan-vua-roi", "a beach umbrella and a beach ball on sand with the sun"),
    ],
    "phan": [
        ("words", "two flash cards, the front one showing a red apple"),
        ("talk", "two people's heads facing each other with one speech bubble between them"),
        ("hear", "a pair of yellow headphones"),
        ("read", "an open book with a red bookmark"),
        ("own", "a yellow pencil next to a microphone. Every icon floats on pure white with no shadow under or behind it"),
    ],
    "tieng-anh-a2": [
        ("hom-qua-ban-lam-gi", "a round clock without numbers inside one orange arrow that runs around it counter-clockwise like a rewind symbol, with a single arrowhead on the left side"),
        ("ky-nghi-cua-toi", "a yellow suitcase with a sun hat on top"),
        ("ngay-xua-toi-tung", "a wooden rocking horse"),
        ("qua-khu-tiep-dien", "a photo camera with a solid yellow flash star with a navy outline above its corner"),
        ("tieu-su", "an open book with a small portrait of a smiling woman with open eyes on one page"),
        ("ke-hoach-cuoi-tuan", "a notepad with a checklist, two green ticks and one empty box"),
        ("du-doan-tuong-lai", "a purple crystal ball on a golden stand"),
        ("dieu-kien-loai-0-va-1", "a wooden signpost with two blank arrows pointing left and right"),
        ("loi-moi-va-de-nghi", "an open envelope with a party card and confetti. Every icon floats on pure white with no shadow under or behind it"),
        ("goi-dien-thoai", "an orange telephone handset with a short curly cord"),
        ("so-sanh-va-mua-sam", "a big blue shopping bag with a much smaller yellow shopping bag beside it"),
        ("bao-nhieu", "three stacks of gold coins of different heights"),
        ("qua-va-khong-du", "a big bare foot seen from the side, coming down on a tiny red sneaker that is much too small for it"),
        ("cua-ai", "a golden key on a key ring with a heart tag"),
        ("toi-cung-vay", "two hands clapping together in a high five, with short yellow lines bursting out above them"),
        ("hoi-duong-va-di-lai", "a compass with a red needle and no letters"),
        ("suc-khoe-va-loi-khuyen", "a white first aid kit with a red cross"),
        ("da-phai-va-khong-the", "a closed golden padlock. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("ban-da-tung", "a thin dark blue passport booklet with a golden plane on the cover"),
        ("vua-moi-da-chua", "a cardboard box that has just been opened, with sparkles coming out"),
    ],
    "tieng-anh-b1": [
        ("ke-lai-mot-chuyen", "a campfire with a marshmallow on a stick"),
        ("da-duoc-bao-lau", "an hourglass with yellow sand"),
        ("qua-khu-hoan-thanh", "a row of dominoes falling over"),
        ("would-va-used-to", "an old brown radio with a big dial"),
        ("hien-tai-hoan-thanh-tiep-dien", "a paint roller with a wide stripe of blue paint behind it"),
        ("tuong-lai-tiep-dien-hoan-thanh", "a telescope pointing at a star"),
        ("dong-tu-theo-sau", "three metal chain links, the middle one orange. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("quy-dinh-va-muc-dich", "a round red no entry road sign with a white bar, without a pole"),
        ("suy-doan-hien-tai", "a magnifying glass over a footprint"),
        ("neu-thi", "a golden magic lamp with a small puff of purple smoke straight above it"),
        ("cong-viec-va-phong-van", "a group of three smiling colleagues close together, seen from the chest up"),
        ("bay-to-y-kien", "an orange megaphone"),
        ("cau-hoi-duoi", "a sitting grey cat with a very long curled tail"),
        ("cau-hoi-gian-tiep", "a silver service bell with a small shine"),
        ("cau-tuong-thuat", "a green parrot on a branch with its beak open"),
        ("tin-tuc-va-su-viec", "a folded newspaper with one picture and plain grey lines. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("bi-dong-moi-thi", "a yellow robot arm lifting a small box"),
        ("menh-de-quan-he", "a red horseshoe magnet pulling two small metal balls"),
        ("so-sanh-nang-cao", "a golden balance scale, one side a little lower"),
        ("cum-dong-tu-thong-dung", "a red toolbox with a hammer and a wrench sticking out"),
    ],
    "tieng-anh-b2": [
        ("viet-email-chuyen-nghiep", "an open laptop with a white envelope on its screen"),
        ("hop-va-thao-luan", "a whiteboard on legs with colourful sticky notes"),
        ("tuong-thuat-loi-noi", "a reporter's microphone lying on a small notepad"),
        ("goi-dien-va-hop-truc-tuyen", "a computer screen showing a video call with two smiling people"),
        ("cac-thi-hoan-thanh-tiep-dien", "a plain orange running shoe without any emblem on its side, with small motion lines behind it. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("tiec-nuoi-va-gia-dinh", "a tipped-over coffee cup with spilled coffee"),
        ("dieu-kien-khong-chi-if", "three closed doors side by side, one red, one yellow, one blue"),
        ("dong-tu-khuyet-thieu-qua-khu", "a big pink eraser rubbing out a wavy navy pencil line, half of the line is already gone"),
        ("gia-dinh-khong-that", "a small castle on a white cloud"),
        ("to-v-hay-v-ing", "a hand with the index finger pointing up and the other fingers folded, a red string tied in a bow around the index finger"),
        ("thuyet-trinh", "a projector screen on a stand with a simple pie chart"),
        ("mo-ta-so-lieu", "a bar chart with four rising coloured bars and an arrow going up"),
        ("tu-noi-nang-cao", "a short and high red arched bridge over blue water"),
        ("nhuong-bo-va-doi-lap", "a tug of war, two fists pulling the two ends of a thick rope that runs diagonally, with a red ribbon tied in the middle of the rope. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("rut-gon-menh-de", "a pair of orange scissors cutting a ribbon"),
        ("dam-phan-va-thuyet-phuc", "a handshake between two hands in different coloured sleeves"),
        ("mao-tu", "one red apple in front of a basket full of apples"),
        ("nho-va-sai-bao", "a hairdresser's comb crossed with a pair of silver scissors"),
        ("cau-tao-tu-va-ket-hop-tu", "plain colourful building blocks without any signs on them, stacked as a small tower"),
        ("than-phien-va-xu-ly", "a damaged cardboard parcel with a sticking plaster on it"),
    ],
    "tieng-anh-c1": [
        ("noi-tu-nhien", "a yellow surfboard on a curling blue wave"),
        ("tinh-luoc-va-thay-the", "a small bonsai tree in a blue pot"),
        ("tuong-lai-nang-cao", "a red and white rocket flying up with a short orange flame and no smoke. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("cau-tao-tu", "a green tree with visible brown roots"),
        ("tu-de-nham-va-ngon-ngu-uoc-luong", "two fish that look the same but have different colours, facing each other"),
        ("dao-ngu-de-nhan-manh", "a cute purple bat hanging upside down from a branch"),
        ("cau-che-va-nhan-manh", "a yellow highlighter pen drawing a yellow stroke"),
        ("dieu-kien-nang-cao", "a white chess knight"),
        ("bang-thai-cach", "a wooden judge's gavel"),
        ("lap-luan-va-phan-bien", "a speaker's stand with a microphone"),
        ("dong-tu-tuong-thuat", "a navy fountain pen with a golden nib"),
        ("bi-dong-nang-cao", "an old gramophone with a golden horn. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("menh-de-quan-he-nang-cao", "a big Russian nesting doll with a middle one and a tiny one standing right in front of it"),
        ("ngon-ngu-tinh-te", "a light blue feather"),
        ("van-phong-hoc-thuat", "a small brown owl wearing a graduation cap"),
        ("trang-tu-binh-luan", "a small bright yellow light bulb with short rays close around it"),
        ("viet-luan-va-tom-tat", "a green typewriter with a blank sheet of paper and blank round keys"),
    ],
    "phat-am-ipa": [
        ("lam-quen-bang-ipa", "an upright hand mirror with a yellow frame and a straight handle at the bottom, a big smiling mouth with red lips and white teeth is reflected in it"),
        ("nguyen-am-ngan-va-dai", "a brown dachshund dog with a very long body, drawn much smaller than the other icons so that there is a lot of white on its left and right"),
        ("nguyen-am-doi", "two red cherries on one stem"),
        ("phu-am-huu-thanh-vo-thanh", "a golden bell ringing with small lines. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
        ("nhung-am-nguoi-viet-hay-lan", "a pair of socks in two different colours, one green and one orange"),
        ("am-cuoi", "a black and white checkered finish flag"),
        ("duoi-s-va-ed", "a small colourful kite with a long curled tail"),
        ("trong-am-tu", "a red drum with two drumsticks"),
        ("nhan-cau-noi-am-ngu-dieu", "a red roller coaster car on the top of a small curved track"),
        ("noi-am-va-giam-am", "three colourful paper clips hooked into each other so that they form a chain"),
    ],
    "khac": [
        ("review", "a blue dumbbell"),
        ("final", "a golden trophy cup with two handles"),
        ("star", "a shiny yellow star. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
    ],
}

# drawn after the others, on a sheet of their own, so that the older sheets stay as they were: group/name
LATER = [
    ("phan/drill", "five plain toy building bricks in red, yellow, blue and green, put together into a small wall"),
    ("tieng-anh-a2/quick-hay-quickly", "a running brown hare seen from the side with three short speed lines behind it"),
    ("tieng-anh-b1/myself-va-each-other", "two small penguins hugging each other"),
    ("khac/own-book", "a closed orange notebook with a red heart on the cover and a ribbon"),
    ("khac/carry", "a smartphone and an open laptop side by side with one curved green arrow going from the phone to the laptop"),
    ("khac/exam", "a blank exam paper with a red wax seal and a pencil"),
    ("khac/ear", "a big ear with three curved navy sound waves beside it"),
    ("khac/calendar", "a wall calendar page with a sun-yellow flame on it. Every icon is rather small, well away from its neighbours, and floats on pure white with no shadow under or behind it"),
    ("khac/letter", "a white envelope closed with a red heart"),
]


FOUR = SHEET.split(" Row 1:")[0].replace("9 separate icons in a 3 by 3", "4 separate icons in a 2 by 2") + " Row 1: {}; {}. Row 2: {}; {}. Square."


def sheets() -> dict[str, tuple[str, list[str]]]:
    """The sheets to ask for, nine icons each: name -> (sentence, the icons on it in reading order, as course/lesson)."""
    flat = [(f"{course}/{slug}", what) for course, icons in ICONS.items() for slug, what in icons] + LATER
    assert len(flat) % 9 == 0, len(flat)
    return {f"sheet-{i // 9 + 1:02}": (SHEET.format(*(w for _, w in flat[i : i + 9])), [k for k, _ in flat[i : i + 9]]) for i in range(0, len(flat), 9)}


def word_sheets() -> dict[str, tuple[str, list[str]]]:
    """The same for the words of A1 (words.py), as lesson/word."""
    flat = [(f"{lesson}/{word}", what) for lesson, words in WORDS.items() for word, what in words]
    assert len(flat) % 9 == 0, len(flat)
    return {f"words-{i // 9 + 1:02}": (SHEET.format(*(w for _, w in flat[i : i + 9])), [k for k, _ in flat[i : i + 9]]) for i in range(0, len(flat), 9)}


def again() -> str:
    """The words of AGAIN, asked for in the chat of the sheet before."""
    return FOUR.format(*(what for _, what in AGAIN))


def every() -> dict[str, str]:
    """Every picture by its name, with the sentence it is asked for in."""
    return {
        **{f"mascot-{k}": MASCOT.format(pose=v) for k, v in MASCOTS.items()},
        **{f"level-{k}": MASCOT.format(pose=v) for k, v in LEVELS.items()},
        **{f"scene-{k}": SCENE.format(scene=v) for k, v in SCENES.items()},
        **{k: s for k, (s, _) in sheets().items()},
        **{k: s for k, (s, _) in word_sheets().items()},
        "words-again": again(),
    }
