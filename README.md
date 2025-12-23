# 📚 Dictionary Web Application

A modern, feature-rich dictionary web application that provides comprehensive word definitions, visual context, and advanced linguistic features. Built with vanilla JavaScript, HTML, and CSS - no frameworks required.

![Dictionary Web Application](https://img.shields.io/badge/Status-Complete-success)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow)
![HTML5](https://img.shields.io/badge/HTML5-Latest-orange)
![CSS3](https://img.shields.io/badge/CSS3-Modern-blue)

## ✨ Features

### Core Features
- **Word Definitions**: Comprehensive definitions with noun and verb meanings
- **Phonetic Information**: IPA phonetic transcriptions and audio pronunciation
- **Part of Speech**: Clear categorization (noun, verb, etc.)
- **Example Sentences**: Contextual usage examples for better understanding

### Advanced Linguistic Features
- **Other Word Forms**: Displays plural, past tense, present participle, comparative, and superlative forms
- **Related Words**: Synonyms and antonyms with clickable badges for quick navigation
- **Idioms & Phrases**: Common idioms and phrases containing the searched word
- **Etymology**: Word origin and historical language roots

### Visual Features
- **Related Images**: High-quality images from Pexels API (1-3 images initially, expandable)
- **Related Videos**: Educational videos related to the word (1-2 videos initially, expandable)
- **Media Attribution**: Proper attribution to Pexels contributors

### User Experience
- **Dark/Light Mode**: Toggle between themes with persistent preference
- **Search History**: Quick access to recently searched words (last 5)
- **Favorites**: Save and manage favorite words
- **Copy Definition**: One-click copy of definition text to clipboard
- **Tabbed Navigation**: Organized content in Definition, Images, and Videos tabs
- **Responsive Design**: Fully responsive layout for all screen sizes
- **Loading States**: Visual feedback during API requests
- **Error Handling**: Graceful error handling with user-friendly messages

### Data Persistence
- **localStorage**: All user preferences, search history, and favorites are saved locally
- **Theme Persistence**: Remembers your preferred theme (light/dark)
- **Search History**: Automatically saves last 5 searches
- **Favorites**: Persistent favorite words list

## 🛠️ Technologies Used

- **HTML5**: Semantic markup
- **CSS3**: Modern styling with CSS variables, flexbox, and grid
- **JavaScript (ES6+)**: Vanilla JavaScript with async/await
- **Font Awesome**: Icons
- **Google Fonts**: Poppins font family

## 🌐 APIs Used

### Primary APIs
1. **DictionaryAPI.dev** (Free, No API Key Required)
   - Word definitions, phonetics, meanings, examples
   - Etymology (origin field)
   - Synonyms and antonyms

2. **Pexels API** (Free, API Key Required)
   - High-quality images
   - Educational videos
   - [Get your free API key](https://www.pexels.com/api/)

### Fallback/Enhancement APIs
3. **Datamuse API** (Free, No API Key Required)
   - Word forms (plural, past tense, etc.)
   - Additional synonyms and antonyms
   - Idioms and phrases

4. **Wiktionary API** (Free, No API Key Required)
   - Comprehensive etymology data
   - Word origin information

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- A Pexels API key (optional, for images and videos)

### Installation

1. **Clone or download the repository**
   ```bash
   git clone <repository-url>
   cd Dictionary
   ```

2. **Get a Pexels API Key** (Optional but recommended)
   - Visit [Pexels API](https://www.pexels.com/api/)
   - Sign up for a free account
   - Copy your API key

3. **Configure the API Key**
   - Open `script.js`
   - Find the line: `const PEXELS_API_KEY = "..."`
   - Replace with your Pexels API key:
     ```javascript
     const PEXELS_API_KEY = "YOUR_PEXELS_API_KEY_HERE";
     ```

4. **Open the Application**
   - Simply open `index.html` in your web browser
   - Or use a local server:
     ```bash
     # Using Python
     python -m http.server 8000
     
     # Using Node.js (http-server)
     npx http-server
     
     # Using PHP
     php -S localhost:8000
     ```
   - Navigate to `http://localhost:8000`

## 📖 Usage

### Basic Search
1. Enter a word in the search box
2. Click "Search" or press Enter
3. View comprehensive results in the Definition tab

### Features Guide

#### **Definition Tab**
- View word definitions, phonetics, and meanings
- See example sentences
- Explore word forms (plural, past tense, etc.)
- Check synonyms and antonyms (clickable for new searches)
- Read idioms and phrases
- Learn word etymology

#### **Images Tab**
- Browse related images
- Click "Show More" to see additional images
- Click on images to view full size

#### **Videos Tab**
- Watch educational videos
- Click "Show More" to see additional videos
- Click on videos to play

#### **Favorites**
- Click the star icon (⭐) next to any word to favorite it
- View favorites in the search history section
- Click favorites to search again

#### **Search History**
- Recent searches appear below the search box
- Click any history item to search again
- Automatically limited to last 5 searches

#### **Copy Definition**
- Click the copy icon (📋) to copy the full definition
- Visual feedback confirms successful copy

#### **Theme Toggle**
- Click the moon/sun icon in the top-right corner
- Toggle between light and dark mode
- Preference is saved automatically

## 📁 Project Structure

```
Dictionary/
│
├── index.html          # Main HTML structure
├── style.css           # All styling and themes
├── script.js           # Application logic and API integration
└── README.md           # This file
```

## 🎨 Features Breakdown

### Word Information
- **Definitions**: Noun and verb meanings displayed separately
- **Phonetics**: IPA notation with audio pronunciation
- **Examples**: Multiple example sentences for context
- **Part of Speech**: Visual badges for noun/verb

### Advanced Features
- **Word Forms**: Automatically detects and displays:
  - Plural forms
  - Past tense
  - Present participle
  - Comparative/Superlative
- **Related Words**: 
  - Synonyms (clickable)
  - Antonyms (clickable)
- **Idioms & Phrases**: Common phrases containing the word
- **Etymology**: Historical word origin and language roots

### Media Integration
- **Images**: 1-3 images initially, expandable to show more
- **Videos**: 1-2 videos initially, expandable to show more
- **Attribution**: Proper credit to Pexels contributors

### User Interface
- **Modern Design**: Clean, card-based layout
- **Tabbed Navigation**: Organized content tabs
- **Responsive**: Works on desktop, tablet, and mobile
- **Accessible**: ARIA labels and semantic HTML
- **Smooth Animations**: Subtle transitions and hover effects

## 💾 Data Storage

The application uses `localStorage` to persist:
- **Theme Preference**: `"theme"` (light/dark)
- **Search History**: `"searchHistory"` (array of last 5 words)
- **Favorites**: `"favorites"` (array of favorited words)

All data is stored locally in your browser and persists across sessions.

## 🌐 Browser Support

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Opera (latest)

## 🔧 Configuration

### API Keys
- **Pexels API Key**: Required for images and videos
  - Location: `script.js` line 13
  - Get free key at: https://www.pexels.com/api/

### Optional Settings
- **Max History Items**: Change `MAX_HISTORY_ITEMS` in `script.js` (default: 5)
- **Image Count**: Modify `per_page` parameter in `fetchWordImages()` (default: 3)
- **Video Count**: Modify `per_page` parameter in `fetchWordVideos()` (default: 2)

## 🐛 Troubleshooting

### Images/Videos Not Showing
- Verify your Pexels API key is correctly set in `script.js`
- Check browser console for API errors
- Ensure you have an active internet connection

### Audio Not Playing
- Some words may not have audio from DictionaryAPI.dev
- The app automatically falls back to browser Text-to-Speech
- Ensure your browser supports the Web Speech API

### Etymology Not Available
- Not all words have etymology data
- The app tries multiple sources (DictionaryAPI.dev, Wiktionary)
- Some words may show "Etymology information not available"

## 📝 Code Structure

### JavaScript Organization
- **Constants**: API URLs and configuration
- **Theme Management**: Light/dark mode functions
- **API Functions**: Fetch functions for all APIs
- **Data Extraction**: Parse and extract data from API responses
- **UI Rendering**: Display functions for all content
- **Event Handlers**: User interaction handlers
- **localStorage**: Data persistence functions

### CSS Organization
- **CSS Variables**: Theme colors and spacing
- **Layout**: Flexbox and Grid layouts
- **Components**: Cards, buttons, tabs, badges
- **Responsive**: Media queries for mobile devices
- **Animations**: Transitions and hover effects

## 🎯 Future Enhancements

Potential improvements:
- [ ] Word pronunciation with multiple accents
- [ ] Translation feature
- [ ] Word of the day
- [ ] Export favorites as PDF
- [ ] Share definitions on social media
- [ ] Offline mode with service workers
- [ ] Multiple language support

## 📄 License

This project is open source and available for educational purposes.

## 👨‍💻 Development

### Code Style
- Clean, modular, and well-commented code
- No inline CSS or JavaScript
- Semantic HTML5
- Modern ES6+ JavaScript
- CSS variables for theming

### Best Practices
- ✅ No frameworks (vanilla JavaScript)
- ✅ Responsive design
- ✅ Accessibility considerations
- ✅ Error handling
- ✅ Graceful fallbacks
- ✅ Code comments and documentation

## 🙏 Acknowledgments

- **DictionaryAPI.dev**: Free dictionary API
- **Pexels**: High-quality images and videos
- **Datamuse**: Linguistic data API
- **Wiktionary**: Etymology data
- **Font Awesome**: Icons
- **Google Fonts**: Typography

## 📞 Support

For issues, questions, or contributions, please refer to the project repository.

---

**Built with ❤️ using vanilla JavaScript, HTML, and CSS**
