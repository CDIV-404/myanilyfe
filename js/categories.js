window.ANILyfeCategories = [
  {
    id: 'collectibles',
    title: 'Collectibles',
    short: 'Collectibles',
    description: 'Limited pieces, display items and fan collectibles',
    headline: 'For fans who love collecting special anime items.',
    products: ['Anime trading cards', 'Badges and enamel pins', 'Limited-edition merchandise', 'Character miniatures', 'Mystery boxes', 'Special-edition memorabilia', 'Collectible sets'],
    whoCanSell: 'Anime merchandise vendors, collectors, resellers and businesses dealing in collectible products.',
    important: '',
    image: 'assets/images/web/figures-display.jpg',
    icon: 'sparkles'
  },
  {
    id: 'accessories',
    title: 'Accessories',
    short: 'Accessories',
    description: 'Keychains, pins, charms and everyday anime gear',
    headline: 'Small details. Big anime energy.',
    products: ['Keychains and keyholders', 'Phone cases', 'Necklaces, bracelets and rings', 'Stickers and decals', 'Bags and wallets', 'Wristbands and caps', 'Laptop and desk accessories', 'Other anime fashion accessories'],
    whoCanSell: 'Accessory vendors, fashion accessory brands, handmade product creators and anime merchandise sellers.',
    important: '',
    image: 'assets/images/accessories.png',
    icon: 'key-round'
  },
  {
    id: 'figures',
    title: 'Figures',
    short: 'Figures',
    description: 'Collectible figures, statues and character displays',
    headline: 'Bring your favourite anime characters to life.',
    products: ['Action figures', 'Character statues and figurines', 'Collectible character models', 'Miniature figures', 'Model kits', 'Character display sets', 'Anime-themed desk figures'],
    whoCanSell: 'Figure retailers, toy vendors, collectors and sellers of character merchandise.',
    important: '',
    image: 'assets/images/figures.png',
    icon: 'bot'
  },
  {
    id: 'manga',
    title: 'Manga & Books',
    short: 'Manga',
    description: 'Manga volumes, art books and light novels',
    headline: 'Discover stories beyond the screen.',
    products: ['Manga volumes and collections', 'Light novels', 'Anime art books', 'Character guidebooks', 'Licensed anime publications', 'Original anime-inspired stories', 'Fantasy and adventure books'],
    whoCanSell: 'Bookshops, manga retailers, authors, independent publishers and legitimate book distributors.',
    important: 'Only list books and publications you own the rights to sell or are authorised to distribute.',
    image: 'assets/images/manga.png',
    icon: 'book-open'
  },
  {
    id: 'art',
    title: 'Wall Arts',
    short: 'Wall Arts',
    description: 'Wall art, prints and posters',
    headline: 'Turn your space into an anime-inspired world.',
    products: ['Anime posters', 'Framed artwork', 'Canvas prints', 'Wall stickers', 'Character portraits', 'Anime-inspired paintings', 'Custom wall decorations', 'Original anime-inspired digital artwork'],
    whoCanSell: 'Artists, graphic designers, illustrators, printing businesses and home-decoration vendors.',
    important: 'Artwork must be original, licensed or otherwise authorised for commercial sale.',
    image: 'assets/images/art.png',
    icon: 'image'
  },
  {
    id: 'apparel',
    title: 'Apparel',
    short: 'Apparel',
    description: 'Hoodies, tees and anime streetwear',
    headline: 'Wear your favourite anime wherever you go.',
    products: ['Graphic T-shirts', 'Hoodies and sweatshirts', 'Jackets', 'Trousers and shorts', 'Cosplay outfits and costumes', 'Jerseys', 'Caps', 'Other anime-themed clothing'],
    whoCanSell: 'Fashion brands, clothing retailers, tailors, fashion designers and anime streetwear businesses.',
    important: '',
    image: 'assets/images/apparel.png',
    icon: 'shirt'
  },
  {
    id: 'gaming',
    title: 'Gaming Products',
    short: 'Gaming',
    description: 'Safe toys, novelty gadgets and anime-inspired play products',
    headline: 'Fun toys, playful gadgets and anime-inspired novelties.',
    products: ['LED spinning kunai toys', 'Light-up toys and novelty gadgets', 'Foam and plastic props', 'Fidget and spinning toys', 'Character plushies', 'Interactive toys and mini games', 'Toy accessories', 'Creative desk toys and play props'],
    whoCanSell: 'Toy retailers, novelty product vendors, gadget sellers and creators of anime-inspired toys.',
    important: 'Gaming Products does not mean consoles or computers. Only safe, lawful toys and novelty products are permitted. Weapons, concealed blades, disguised weapons and dangerous products are prohibited.',
    image: 'assets/images/gaming.png',
    icon: 'gamepad-2'
  }
];

window.ANILyfeCategoryForId = function(id){
  return window.ANILyfeCategories.find(category => category.id === id) || null;
};

/* Category artwork used as the anime fallback for products without photos. */
window.ANILyfeCategoryImageFor = function(name){
  const key = window.catKey ? catKey(name) : null;
  const category = key
    ? window.ANILyfeCategories.find(category => catKey(category.title) === key)
    : null;
  return category ? category.image : 'assets/images/placeholder.svg';
};
