/* ============================================
   Dictionary Web Application
   Main JavaScript File
   ============================================ */

// ============================================
// Constants and DOM Elements
// ============================================
const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";
// Pexels API - Free, high-quality images and videos
// Get your free API key at https://www.pexels.com/api/
// Replace "YOUR_PEXELS_API_KEY_HERE" with your actual API key
const PEXELS_API_KEY = "NB1z5L1mzRinJLFZLUutzeYFFjI3V3clkg2d2gj2ZGCxo2FUxSUzF8uP"; // Pexels API key
const PEXELS_IMAGE_API = "https://api.pexels.com/v1/search";
const PEXELS_VIDEO_API = "https://api.pexels.com/videos/search";
// Datamuse API - Free linguistic data API for word forms, examples, and related words
const DATAMUSE_API = "https://api.datamuse.com/words";
// Wiktionary API - Free etymology API (no API key required)
const WIKTIONARY_API = "https://en.wiktionary.org/w/api.php";
const result = document.getElementById("result");
const sound = document.getElementById("sound");
const searchBtn = document.getElementById("search-btn");
const inpWord = document.getElementById("inp-word");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");

// Store current word for TTS fallback
let currentWordForTTS = null;

// DOM Elements for search history
const searchHistoryContainer = document.getElementById("search-history");
const MAX_HISTORY_ITEMS = 5;

// Store current search data for tabs and copy functionality
let currentSearchData = {
    word: null,
    definition: null,
    images: [],
    videos: []
};

// ============================================
// Theme Management Functions
// ============================================

/**
 * Initialize theme from localStorage or default to light
 */
function initializeTheme() {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeIcon(savedTheme);
}

/**
 * Toggle between light and dark theme
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    updateThemeIcon(newTheme);
}

/**
 * Update theme toggle state based on current theme
 * The toggle position is controlled by CSS based on data-theme attribute
 * @param {string} theme - Current theme ('light' or 'dark')
 */
function updateThemeIcon(theme) {
    // Toggle state is automatically handled by CSS based on [data-theme] attribute
    // No additional JavaScript needed - the knob position is controlled by CSS transform
    // Light mode: knob on left (default)
    // Dark mode: knob on right (via [data-theme="dark"] .toggle-knob transform)
}

// ============================================
// Input Validation Functions
// ============================================

/**
 * Validate and sanitize user input
 * @param {string} input - User input string
 * @returns {string|null} - Trimmed input or null if invalid
 */
function validateInput(input) {
    const trimmed = input.trim();
    if (!trimmed) {
        return null;
    }
    // Remove extra whitespace and return
    return trimmed.replace(/\s+/g, " ");
}

// ============================================
// UI State Management Functions
// ============================================

/**
 * Show loading state in result container and search button
 */
function showLoadingState() {
    result.className = "result loading";
    result.innerHTML = `
        <div>
            <i class="fas fa-spinner fa-spin"></i>
            <span>Loading...</span>
        </div>
    `;
    searchBtn.disabled = true;
    inpWord.disabled = true;
    const btnText = searchBtn.querySelector(".btn-text");
    const btnLoader = searchBtn.querySelector(".btn-loader");
    if (btnText) btnText.style.display = "none";
    if (btnLoader) btnLoader.style.display = "inline-block";
}

/**
 * Hide loading state and re-enable search button
 */
function hideLoadingState() {
    result.className = "result";
    searchBtn.disabled = false;
    inpWord.disabled = false;
    const btnText = searchBtn.querySelector(".btn-text");
    const btnLoader = searchBtn.querySelector(".btn-loader");
    if (btnText) btnText.style.display = "inline-block";
    if (btnLoader) btnLoader.style.display = "none";
}

/**
 * Display error message in result container
 * @param {string} message - Error message to display
 * @param {string} icon - Font Awesome icon class (optional)
 */
function showError(message, icon = "fa-exclamation-circle") {
    hideLoadingState();
    result.innerHTML = `
        <div class="error">
            <i class="fas ${icon}"></i>
            <h3>${message}</h3>
        </div>
    `;
}

/**
 * Display "no results found" message
 */
function showNoResults() {
    showError("Word not found. Please check your spelling and try again.", "fa-search");
}

/**
 * Display "empty input" message
 */
function showEmptyInput() {
    showError("Please enter a word to search", "fa-keyboard");
}

/**
 * Display empty state message (before any search)
 */
function showEmptyState() {
    result.className = "result empty-state";
    result.innerHTML = `
        <div class="empty-state-content">
            <i class="fas fa-book"></i>
            <p>Start by searching for any English word 📘</p>
        </div>
    `;
}

/**
 * Display API error message
 */
function showApiError() {
    showError("Failed to fetch word definition. Please check your connection and try again.", "fa-wifi");
}

// ============================================
// API Functions
// ============================================

/**
 * Fetch word definition from API
 * @param {string} word - Word to search for
 * @returns {Promise<Object|null>} - API response data or null if word not found
 */
async function fetchWordDefinition(word) {
    try {
        const response = await fetch(`${API_URL}${word}`);
        
        // Handle 404 (word not found) as a valid case, not an error
        if (response.status === 404) {
            return null;
        }
        
        // Handle other HTTP errors as actual errors
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Check if API returned "No Definitions Found" in response body
        if (data.title === "No Definitions Found" || (Array.isArray(data) && data.length === 0)) {
            return null;
        }
        
        return data;
    } catch (error) {
        // Only log and re-throw actual network/API errors (not 404s)
        if (error.message && !error.message.includes("404")) {
            console.error("API Error:", error);
        }
        throw error;
    }
}

/**
 * Fetch related images for a word using Pexels API
 * Returns 1-3 images related to the searched word
 * Uses actual keyword-based search to get relevant images
 * @param {string} word - Word to search images for
 * @returns {Promise<Array>} - Array of image objects with url and alt text, or empty array on error
 */
async function fetchWordImages(word) {
    // If API key is not set, return empty array (graceful fallback)
    if (!PEXELS_API_KEY || PEXELS_API_KEY === "YOUR_PEXELS_API_KEY_HERE") {
        console.log("Pexels API key not configured. Images will not be displayed.");
        console.log("Get your free API key at https://www.pexels.com/api/");
        return [];
    }
    
    try {
        // Build the Pexels API URL
        const apiUrl = `${PEXELS_IMAGE_API}?query=${encodeURIComponent(word)}&per_page=3`;
        
        const response = await fetch(apiUrl, {
            headers: {
                'Authorization': PEXELS_API_KEY
            }
        });
        
        // Handle API errors gracefully
        if (!response.ok) {
            const errorText = await response.text().catch(() => "Unknown error");
            console.warn(`Pexels Image API error (${response.status}):`, errorText.substring(0, 100));
            if (response.status === 401) {
                console.warn("Invalid Pexels API key. Please check your API key.");
            }
            return [];
        }
        
        const data = await response.json();
        
        // Extract image URLs and alt text from Pexels response
        if (data.photos && Array.isArray(data.photos) && data.photos.length > 0) {
            const images = data.photos.slice(0, 3).map(photo => ({
                url: photo.src?.large || photo.src?.medium || photo.src?.original || "",
                alt: photo.alt || `Image related to ${word}`,
                thumb: photo.src?.medium || photo.src?.small || ""
            })).filter(img => img.url !== ""); // Filter out images without URLs
            
            console.log(`Successfully fetched ${images.length} images for "${word}" from Pexels`);
            return images;
        }
        
        console.log(`No images found for "${word}" in Pexels`);
        return [];
    } catch (error) {
        // Log error but don't break the dictionary functionality
        console.error("Image fetch error:", error);
        return [];
    }
}

/**
 * Fetch related videos for a word using Pexels API
 * Returns 1-2 videos related to the searched word
 * @param {string} word - Word to search videos for
 * @returns {Promise<Array>} - Array of video objects with url and alt text, or empty array on error
 */
async function fetchWordVideos(word) {
    // If API key is not set, return empty array (graceful fallback)
    if (!PEXELS_API_KEY || PEXELS_API_KEY === "YOUR_PEXELS_API_KEY_HERE") {
        console.log("Pexels API key not configured. Videos will not be displayed.");
        return [];
    }
    
    try {
        // Build the Pexels Video API URL
        const apiUrl = `${PEXELS_VIDEO_API}?query=${encodeURIComponent(word)}&per_page=2`;
        
        const response = await fetch(apiUrl, {
            headers: {
                'Authorization': PEXELS_API_KEY
            }
        });
        
        // Handle API errors gracefully
        if (!response.ok) {
            const errorText = await response.text().catch(() => "Unknown error");
            console.warn(`Pexels Video API error (${response.status}):`, errorText.substring(0, 100));
            if (response.status === 401) {
                console.warn("Invalid Pexels API key. Please check your API key.");
            }
            return [];
        }
        
        const data = await response.json();
        
        // Extract video URLs and alt text from Pexels response
        if (data.videos && Array.isArray(data.videos) && data.videos.length > 0) {
            const videos = data.videos.slice(0, 2).map(video => {
                // Get video URL (prefer hd, fallback to sd, then any available)
                let videoUrl = "";
                if (video.video_files && Array.isArray(video.video_files)) {
                    videoUrl = video.video_files.find(file => file.quality === 'hd')?.link ||
                              video.video_files.find(file => file.quality === 'sd')?.link ||
                              video.video_files[0]?.link || "";
                }
                
                // Get thumbnail (Pexels uses 'image' property)
                const thumbnail = video.image || "";
                
                return {
                    url: videoUrl,
                    thumbnail: thumbnail,
                    alt: `Video related to ${word}`,
                    duration: video.duration || 0
                };
            }).filter(vid => vid.url !== ""); // Filter out videos without URLs
            
            console.log(`Successfully fetched ${videos.length} videos for "${word}" from Pexels`);
            return videos;
        }
        
        console.log(`No videos found for "${word}" in Pexels`);
        return [];
    } catch (error) {
        // Log error but don't break the dictionary functionality
        console.error("Video fetch error:", error);
        return [];
    }
}

// ============================================
// Audio Functions
// ============================================

/**
 * Find phonetic with audio from API data
 * @param {Array} phonetics - Array of phonetic objects
 * @returns {Object|null} - Phonetic object with audio or null
 */
function findPhoneticWithAudio(phonetics) {
    if (!phonetics || !Array.isArray(phonetics)) {
        return null;
    }
    return phonetics.find(p => p.audio && p.audio.trim() !== "") || null;
}

/**
 * Set audio source for pronunciation
 * @param {Object|null} phonetic - Phonetic object with audio or null
 * @param {string} word - Word text for TTS fallback
 */
function setAudioSource(phonetic, word) {
    currentWordForTTS = word; // Store word for TTS fallback
    
    if (phonetic && phonetic.audio) {
        sound.setAttribute("src", phonetic.audio);
    } else {
        sound.removeAttribute("src");
    }
}

/**
 * Check if Web Speech API is available
 * @returns {boolean} - True if Web Speech API is supported
 */
function isWebSpeechAPIAvailable() {
    return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/**
 * Play pronunciation using Web Speech API (Text-to-Speech)
 * @param {string} word - Word to pronounce
 */
function playSoundWithTTS(word) {
    if (!isWebSpeechAPIAvailable()) {
        alert("Text-to-speech is not supported in your browser.");
        return;
    }

    // Stop any ongoing speech
    window.speechSynthesis.cancel();

    // Create speech utterance
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1;
    utterance.volume = 1;

    // Handle errors
    utterance.onerror = (event) => {
        console.error("TTS Error:", event);
        alert("Unable to play pronunciation. Please try again.");
    };

    // Speak the word
    window.speechSynthesis.speak(utterance);
}

/**
 * Play pronunciation audio
 * Uses dictionary API audio if available, falls back to Web Speech API
 */
function playSound() {
    // First, try to play audio from dictionary API
    if (sound.src && sound.src.trim() !== "") {
        sound.play()
            .then(() => {
                // Audio played successfully
            })
            .catch(error => {
                console.error("Audio playback error:", error);
                // Fallback to TTS if audio URL fails
                if (currentWordForTTS) {
                    playSoundWithTTS(currentWordForTTS);
                } else {
                    alert("Unable to play audio. Please try again.");
                }
            });
    } else {
        // No audio URL available, use TTS fallback
        if (currentWordForTTS) {
            playSoundWithTTS(currentWordForTTS);
        } else {
            alert("No audio available for this word.");
        }
    }
}

// ============================================
// Search History Functions
// ============================================

/**
 * Get search history from localStorage
 * @returns {Array<string>} - Array of searched words
 */
function getSearchHistory() {
    const history = localStorage.getItem("searchHistory");
    return history ? JSON.parse(history) : [];
}

/**
 * Save search history to localStorage
 * @param {Array<string>} history - Array of searched words
 */
function saveSearchHistory(history) {
    localStorage.setItem("searchHistory", JSON.stringify(history));
}

/**
 * Add word to search history
 * @param {string} word - Word to add to history
 */
function addToSearchHistory(word) {
    let history = getSearchHistory();
    
    // Remove word if it already exists (to move it to the top)
    history = history.filter(item => item.toLowerCase() !== word.toLowerCase());
    
    // Add word to the beginning
    history.unshift(word);
    
    // Keep only the last MAX_HISTORY_ITEMS
    if (history.length > MAX_HISTORY_ITEMS) {
        history = history.slice(0, MAX_HISTORY_ITEMS);
    }
    
    saveSearchHistory(history);
    displaySearchHistory();
}

/**
 * Display search history in the UI
 */
function displaySearchHistory() {
    const history = getSearchHistory();
    
    if (history.length === 0) {
        searchHistoryContainer.classList.add("hidden");
        return;
    }
    
    searchHistoryContainer.classList.remove("hidden");
    
    let html = `<div class="search-history-title">Recent Searches</div>`;
    html += `<div class="search-history-items">`;
    
    history.forEach(word => {
        html += `<span class="search-history-item" data-word="${word}">${word}</span>`;
    });
    
    html += `</div>`;
    searchHistoryContainer.innerHTML = html;
    
    // Attach click listeners to history items
    const historyItems = searchHistoryContainer.querySelectorAll(".search-history-item");
    historyItems.forEach(item => {
        item.addEventListener("click", () => {
            const word = item.getAttribute("data-word");
            inpWord.value = word;
            handleSearch();
        });
    });
    
    // Display favorites below search history
    displayFavorites();
}

// ============================================
// Favorites Management Functions
// ============================================

/**
 * Get favorites from localStorage
 * @returns {Array<string>} - Array of favorited words
 */
function getFavorites() {
    const favorites = localStorage.getItem("favorites");
    return favorites ? JSON.parse(favorites) : [];
}

/**
 * Save favorites to localStorage
 * @param {Array<string>} favorites - Array of favorited words
 */
function saveFavorites(favorites) {
    localStorage.setItem("favorites", JSON.stringify(favorites));
}

/**
 * Check if a word is in favorites
 * @param {string} word - Word to check
 * @returns {boolean} - True if word is favorited
 */
function isFavorite(word) {
    const favorites = getFavorites();
    return favorites.some(fav => fav.toLowerCase() === word.toLowerCase());
}

/**
 * Toggle favorite status of a word
 * @param {string} word - Word to toggle favorite status
 */
function toggleFavorite(word) {
    let favorites = getFavorites();
    const wordLower = word.toLowerCase();
    
    // Check if word is already favorited
    const index = favorites.findIndex(fav => fav.toLowerCase() === wordLower);
    
    if (index > -1) {
        // Remove from favorites
        favorites.splice(index, 1);
    } else {
        // Add to favorites
        favorites.push(word);
    }
    
    saveFavorites(favorites);
    displayFavorites();
    
    // Update favorite button if it exists
    const favoriteBtn = document.getElementById("favorite-btn");
    if (favoriteBtn) {
        updateFavoriteButton(favoriteBtn, word);
    }
}

/**
 * Update favorite button appearance
 * @param {HTMLElement} button - Favorite button element
 * @param {string} word - Word to check favorite status
 */
function updateFavoriteButton(button, word) {
    if (isFavorite(word)) {
        button.classList.add("favorited");
        button.innerHTML = '<i class="fas fa-star"></i>';
        button.title = "Remove from favorites";
    } else {
        button.classList.remove("favorited");
        button.innerHTML = '<i class="far fa-star"></i>';
        button.title = "Add to favorites";
    }
}

/**
 * Display favorites in the UI below search history
 */
function displayFavorites() {
    const favorites = getFavorites();
    
    // Remove existing favorites section if it exists
    const existingFavorites = document.getElementById("favorites-section");
    if (existingFavorites) {
        existingFavorites.remove();
    }
    
    if (favorites.length === 0) {
        return;
    }
    
    // Create favorites section
    const favoritesSection = document.createElement("div");
    favoritesSection.id = "favorites-section";
    favoritesSection.className = "favorites-section";
    
    let html = `<div class="favorites-title">Favorites</div>`;
    html += `<div class="favorites-items">`;
    
    favorites.forEach(word => {
        html += `<span class="favorite-item" data-word="${word}">${word}</span>`;
    });
    
    html += `</div>`;
    favoritesSection.innerHTML = html;
    
    // Insert after search history
    searchHistoryContainer.parentNode.insertBefore(favoritesSection, searchHistoryContainer.nextSibling);
    
    // Attach click listeners to favorite items
    const favoriteItems = favoritesSection.querySelectorAll(".favorite-item");
    favoriteItems.forEach(item => {
        item.addEventListener("click", () => {
            const word = item.getAttribute("data-word");
            inpWord.value = word;
            handleSearch();
        });
    });
}

// ============================================
// DOM Update Functions
// ============================================

/**
 * Extract and format phonetic text from API data
 * @param {Object} wordData - Word data from API
 * @returns {string} - Formatted phonetic text
 */
function getPhoneticText(wordData) {
    if (wordData.phonetic) {
        return `/${wordData.phonetic}/`;
    }
    
    // Try to get phonetic from phonetics array
    if (wordData.phonetics && Array.isArray(wordData.phonetics)) {
        const phoneticWithText = wordData.phonetics.find(p => p.text);
        if (phoneticWithText && phoneticWithText.text) {
            return `/${phoneticWithText.text}/`;
        }
    }
    
    return "";
}

/**
 * Extract noun meaning from API data
 * Returns the first meaning that is not a verb
 * @param {Object} wordData - Word data from API
 * @returns {Object|null} - Noun meaning object or null
 */
function extractNounMeaning(wordData) {
    if (!wordData.meanings || !Array.isArray(wordData.meanings)) {
        return null;
    }
    
    // Find first meaning that is not a verb
    const nounMeaning = wordData.meanings.find(
        meaning => meaning.partOfSpeech && 
                   meaning.partOfSpeech.toLowerCase() !== "verb"
    );
    
    return nounMeaning || (wordData.meanings.length > 0 ? wordData.meanings[0] : null);
}

/**
 * Extract verb meaning from API data
 * Returns the first meaning where partOfSpeech is "verb"
 * @param {Object} wordData - Word data from API
 * @returns {Object|null} - Verb meaning object or null
 */
function extractVerbMeaning(wordData) {
    if (!wordData.meanings || !Array.isArray(wordData.meanings)) {
        return null;
    }
    
    // Find first meaning that is a verb
    const verbMeaning = wordData.meanings.find(
        meaning => meaning.partOfSpeech && 
                   meaning.partOfSpeech.toLowerCase() === "verb"
    );
    
    return verbMeaning || null;
}

/**
 * Get part of speech from meaning object
 * @param {Object} meaning - Meaning object from API
 * @returns {string} - Part of speech or empty string
 */
function getPartOfSpeechFromMeaning(meaning) {
    return meaning && meaning.partOfSpeech ? meaning.partOfSpeech : "";
}

/**
 * Get word definition from meaning object
 * @param {Object} meaning - Meaning object from API
 * @returns {string} - Definition or empty string
 */
function getDefinitionFromMeaning(meaning) {
    if (meaning && 
        meaning.definitions && 
        Array.isArray(meaning.definitions) && 
        meaning.definitions.length > 0) {
        return meaning.definitions[0].definition || "";
    }
    return "";
}

/**
 * Get word example from meaning object
 * @param {Object} meaning - Meaning object from API
 * @returns {string} - Example sentence or empty string
 */
function getExampleFromMeaning(meaning) {
    if (meaning && 
        meaning.definitions && 
        Array.isArray(meaning.definitions) && 
        meaning.definitions.length > 0) {
        return meaning.definitions[0].example || "";
    }
    return "";
}

/**
 * Get all example sentences from all meanings
 * @param {Object} wordData - Word data from API
 * @returns {Array<string>} - Array of example sentences
 */
function getAllExamples(wordData) {
    const examples = [];
    if (!wordData.meanings || !Array.isArray(wordData.meanings)) {
        return examples;
    }
    
    wordData.meanings.forEach(meaning => {
        if (meaning.definitions && Array.isArray(meaning.definitions)) {
            meaning.definitions.forEach(def => {
                if (def.example && def.example.trim() !== "") {
                    examples.push(def.example.trim());
                }
            });
        }
    });
    
    // Remove duplicates
    return [...new Set(examples)];
}

// ============================================
// Idioms & Phrases Functions
// ============================================

/**
 * Extract idioms and phrases from DictionaryAPI.dev response
 * Looks for phrases in definitions, examples, and phrasal verbs
 * @param {Object} wordData - Word data from API
 * @param {string} word - The searched word
 * @returns {Array<Object>} - Array of idiom/phrase objects with text and explanation
 */
function extractIdiomsAndPhrases(wordData, word) {
    const idioms = [];
    const seenPhrases = new Set();
    
    if (!wordData.meanings || !Array.isArray(wordData.meanings)) {
        return idioms;
    }
    
    // Look for phrases in definitions and examples
    wordData.meanings.forEach(meaning => {
        // Check for phrasal verbs and phrases
        if (meaning.definitions && Array.isArray(meaning.definitions)) {
            meaning.definitions.forEach(def => {
                const definitionText = def.definition || "";
                const exampleText = def.example || "";
                
                // Look for quoted phrases in definitions
                const quotedPhrases = definitionText.match(/"([^"]{3,})"/g);
                if (quotedPhrases) {
                    quotedPhrases.forEach(quoted => {
                        const phrase = quoted.replace(/"/g, "");
                        if (phrase.toLowerCase().includes(word.toLowerCase()) && 
                            !seenPhrases.has(phrase.toLowerCase())) {
                            idioms.push({
                                phrase: phrase,
                                explanation: definitionText.length > 100 
                                    ? definitionText.substring(0, 100) + "..." 
                                    : definitionText
                            });
                            seenPhrases.add(phrase.toLowerCase());
                        }
                    });
                }
                
                // Look for phrasal verbs in examples
                if (exampleText) {
                    // Check if example contains multi-word phrases with the searched word
                    const words = exampleText.toLowerCase().split(/\s+/);
                    const wordIndex = words.findIndex(w => w.includes(word.toLowerCase()));
                    if (wordIndex > -1 && wordIndex < words.length - 1) {
                        // Check for adjacent words that might form a phrase
                        const potentialPhrase = exampleText.split(/\s+/)
                            .slice(Math.max(0, wordIndex - 1), wordIndex + 3)
                            .join(" ");
                        if (potentialPhrase.length > word.length + 3 && 
                            !seenPhrases.has(potentialPhrase.toLowerCase())) {
                            idioms.push({
                                phrase: potentialPhrase,
                                explanation: exampleText
                            });
                            seenPhrases.add(potentialPhrase.toLowerCase());
                        }
                    }
                }
            });
        }
    });
    
    return idioms;
}

/**
 * Fetch idioms and phrases from Datamuse API
 * Uses rel_phr and rel_trg to find phrases containing the word
 * @param {string} word - Word to get idioms/phrases for
 * @returns {Promise<Array<Object>>} - Array of idiom/phrase objects
 */
async function fetchIdiomsAndPhrases(word) {
    try {
        // Fetch phrases related to the word
        const response = await fetch(`${DATAMUSE_API}?rel_phr=${encodeURIComponent(word)}&max=10`);
        if (!response.ok) return [];
        
        const data = await response.json();
        const idioms = [];
        
        // Datamuse returns words/phrases, we'll format them as idioms
        data.forEach(item => {
            if (item.word && item.word.toLowerCase().includes(word.toLowerCase())) {
                idioms.push({
                    phrase: item.word,
                    explanation: `A phrase containing "${word}"`
                });
            }
        });
        
        // Also try rel_trg for related usage
        try {
            const trgResponse = await fetch(`${DATAMUSE_API}?rel_trg=${encodeURIComponent(word)}&max=10`);
            if (trgResponse.ok) {
                const trgData = await trgResponse.json();
                trgData.forEach(item => {
                    if (item.word && item.word.toLowerCase().includes(word.toLowerCase()) && 
                        !idioms.some(id => id.phrase === item.word)) {
                        idioms.push({
                            phrase: item.word,
                            explanation: `Commonly used with "${word}"`
                        });
                    }
                });
            }
        } catch (trgError) {
            // Ignore secondary fetch errors
        }
        
        return idioms.slice(0, 8); // Limit to 8 idioms
    } catch (error) {
        console.warn("Idioms fetch error:", error);
        return [];
    }
}

// ============================================
// Etymology Functions
// ============================================

/**
 * Extract etymology from DictionaryAPI.dev response
 * DictionaryAPI.dev provides etymology in the "origin" field
 * @param {Object} wordData - Word data from API
 * @returns {string} - Etymology text or empty string
 */
function extractEtymology(wordData) {
    // DictionaryAPI.dev provides etymology in the "origin" field
    if (wordData.origin && wordData.origin.trim() !== "") {
        return wordData.origin.trim();
    }
    
    // Fallback: Check for etymology field (some APIs use this)
    if (wordData.etymology && wordData.etymology.trim() !== "") {
        return wordData.etymology.trim();
    }
    
    // Fallback: Check if etymology is mentioned in definitions
    if (wordData.meanings && Array.isArray(wordData.meanings)) {
        for (const meaning of wordData.meanings) {
            if (meaning.definitions && Array.isArray(meaning.definitions)) {
                for (const def of meaning.definitions) {
                    const defText = def.definition || "";
                    const lowerDef = defText.toLowerCase();
                    
                    // Look for etymology-related keywords
                    if (lowerDef.includes("origin") || 
                        lowerDef.includes("etymology") || 
                        lowerDef.includes("derived from") ||
                        lowerDef.includes("from latin") ||
                        lowerDef.includes("from greek") ||
                        lowerDef.includes("from old english") ||
                        lowerDef.includes("from french")) {
                        // Extract etymology information
                        // Try to get a more focused etymology sentence
                        const sentences = defText.split(/[.!?]/);
                        for (const sentence of sentences) {
                            const lowerSentence = sentence.toLowerCase();
                            if (lowerSentence.includes("origin") || 
                                lowerSentence.includes("etymology") ||
                                lowerSentence.includes("derived") ||
                                lowerSentence.includes("from latin") ||
                                lowerSentence.includes("from greek")) {
                                return sentence.trim() + ".";
                            }
                        }
                        // If no focused sentence found, return the definition
                        return defText;
                    }
                }
            }
        }
    }
    
    return "";
}

/**
 * Fetch etymology from Wiktionary API (free, no API key required)
 * Wiktionary provides comprehensive etymology data from their collaborative dictionary
 * @param {string} word - Word to get etymology for
 * @returns {Promise<string>} - Etymology text or empty string
 */
async function fetchEtymology(word) {
    try {
        // First, get the sections available for this word
        const sectionsUrl = `${WIKTIONARY_API}?action=parse&page=${encodeURIComponent(word)}&prop=sections&format=json&origin=*`;
        
        const sectionsResponse = await fetch(sectionsUrl);
        if (!sectionsResponse.ok) {
            return "";
        }
        
        const sectionsData = await sectionsResponse.json();
        
        // Check if page exists and has etymology section
        if (!sectionsData.parse || !sectionsData.parse.sections) {
            return "";
        }
        
        // Find the Etymology section index
        const etymologySection = sectionsData.parse.sections.find(
            section => section.line && section.line.toLowerCase().includes("etymology")
        );
        
        if (!etymologySection) {
            return "";
        }
        
        // Fetch the etymology section content
        const etymologyUrl = `${WIKTIONARY_API}?action=parse&page=${encodeURIComponent(word)}&section=${etymologySection.index}&prop=text&format=json&origin=*`;
        
        const etymologyResponse = await fetch(etymologyUrl);
        if (!etymologyResponse.ok) {
            return "";
        }
        
        const etymologyData = await etymologyResponse.json();
        
        if (!etymologyData.parse || !etymologyData.parse.text) {
            return "";
        }
        
        // Extract text from HTML content
        const htmlContent = etymologyData.parse.text["*"];
        
        // Create a temporary DOM element to parse HTML
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = htmlContent;
        
        // Get text content, removing extra whitespace
        let etymologyText = tempDiv.textContent || tempDiv.innerText || "";
        
        // Clean up the text
        etymologyText = etymologyText
            .replace(/\s+/g, " ") // Replace multiple spaces with single space
            .replace(/\n+/g, " ") // Replace newlines with space
            .trim();
        
        // Limit length to avoid overly long etymologies
        if (etymologyText.length > 500) {
            etymologyText = etymologyText.substring(0, 500) + "...";
        }
        
        return etymologyText || "";
    } catch (error) {
        console.warn("Etymology fetch error:", error);
        return "";
    }
}

// ============================================
// Word Forms Extraction Functions
// ============================================

/**
 * Extract word forms from DictionaryAPI.dev response
 * DictionaryAPI.dev doesn't directly provide word forms, so this returns empty
 * Word forms will be fetched from Datamuse API asynchronously
 * @param {Object} wordData - Word data from API
 * @returns {Object} - Object containing word forms (plural, past, etc.)
 */
function extractWordForms(wordData) {
    // DictionaryAPI.dev doesn't provide word forms directly
    // We'll fetch them from Datamuse API asynchronously
    // This function is kept for consistency and future enhancements
    return {
        plural: null,
        pastTense: null,
        pastParticiple: null,
        presentParticiple: null,
        thirdPerson: null,
        comparative: null,
        superlative: null
    };
}

/**
 * Fetch word forms from Datamuse API
 * Uses multiple queries to find different word forms
 * @param {string} word - Word to get forms for
 * @returns {Promise<Object>} - Object containing word forms
 */
async function fetchWordForms(word) {
    const forms = {
        plural: null,
        pastTense: null,
        pastParticiple: null,
        presentParticiple: null,
        thirdPerson: null,
        comparative: null,
        superlative: null
    };
    
    try {
        // Try to find word forms using different patterns
        // Note: Datamuse doesn't directly provide word forms, so we use pattern matching
        const queries = [
            `${DATAMUSE_API}?sp=${word}*&max=30`, // Words starting with the word
            `${DATAMUSE_API}?sp=*${word}&max=30`  // Words ending with the word
        ];
        
        const responses = await Promise.all(queries.map(url => fetch(url).catch(() => null)));
        const allWords = [];
        
        for (const response of responses) {
            if (response && response.ok) {
                const data = await response.json();
                allWords.push(...data.map(item => item.word.toLowerCase()));
            }
        }
        
        const original = word.toLowerCase();
        const uniqueWords = [...new Set(allWords)].filter(w => w !== original);
        
        // Pattern matching for word forms
        uniqueWords.forEach(wordForm => {
            // Plural detection (ends with s, es, ies, etc.)
            if (!forms.plural && wordForm.length > original.length && 
                (wordForm.endsWith('s') || wordForm.endsWith('es')) && 
                !wordForm.endsWith('ss') && !wordForm.endsWith('us')) {
                forms.plural = wordForm;
            }
            
            // Past tense (ends with ed, d, or irregular)
            if (!forms.pastTense && wordForm.endsWith('ed') && wordForm.length >= original.length) {
                forms.pastTense = wordForm;
            }
            
            // Present participle (ends with ing)
            if (!forms.presentParticiple && wordForm.endsWith('ing') && wordForm.length > original.length) {
                forms.presentParticiple = wordForm;
            }
            
            // Comparative (ends with er, longer than original)
            if (!forms.comparative && wordForm.endsWith('er') && wordForm.length > original.length + 1) {
                forms.comparative = wordForm;
            }
            
            // Superlative (ends with est)
            if (!forms.superlative && wordForm.endsWith('est') && wordForm.length > original.length + 2) {
                forms.superlative = wordForm;
            }
        });
        
        return forms;
    } catch (error) {
        console.warn("Word forms fetch error:", error);
        return forms;
    }
}

// ============================================
// Related Words Functions (Synonyms & Antonyms)
// ============================================

/**
 * Extract synonyms and antonyms from DictionaryAPI.dev response
 * @param {Object} wordData - Word data from API
 * @returns {Object} - Object with synonyms and antonyms arrays
 */
function extractRelatedWords(wordData) {
    const related = {
        synonyms: [],
        antonyms: []
    };
    
    if (!wordData.meanings || !Array.isArray(wordData.meanings)) {
        return related;
    }
    
    wordData.meanings.forEach(meaning => {
        if (meaning.definitions && Array.isArray(meaning.definitions)) {
            meaning.definitions.forEach(def => {
                // Extract synonyms
                if (def.synonyms && Array.isArray(def.synonyms)) {
                    def.synonyms.forEach(syn => {
                        if (syn && syn.trim() !== "" && !related.synonyms.includes(syn.trim())) {
                            related.synonyms.push(syn.trim());
                        }
                    });
                }
                
                // Extract antonyms
                if (def.antonyms && Array.isArray(def.antonyms)) {
                    def.antonyms.forEach(ant => {
                        if (ant && ant.trim() !== "" && !related.antonyms.includes(ant.trim())) {
                            related.antonyms.push(ant.trim());
                        }
                    });
                }
            });
        }
        
        // Also check meaning-level synonyms/antonyms
        if (meaning.synonyms && Array.isArray(meaning.synonyms)) {
            meaning.synonyms.forEach(syn => {
                if (syn && syn.trim() !== "" && !related.synonyms.includes(syn.trim())) {
                    related.synonyms.push(syn.trim());
                }
            });
        }
        
        if (meaning.antonyms && Array.isArray(meaning.antonyms)) {
            meaning.antonyms.forEach(ant => {
                if (ant && ant.trim() !== "" && !related.antonyms.includes(ant.trim())) {
                    related.antonyms.push(ant.trim());
                }
            });
        }
    });
    
    return related;
}

/**
 * Fetch synonyms from Datamuse API
 * @param {string} word - Word to get synonyms for
 * @returns {Promise<Array<string>>} - Array of synonym words
 */
async function fetchSynonyms(word) {
    try {
        const response = await fetch(`${DATAMUSE_API}?rel_syn=${encodeURIComponent(word)}&max=10`);
        if (!response.ok) return [];
        
        const data = await response.json();
        return data.map(item => item.word).filter(word => word && word.trim() !== "");
    } catch (error) {
        console.warn("Synonyms fetch error:", error);
        return [];
    }
}

/**
 * Fetch antonyms from Datamuse API
 * @param {string} word - Word to get antonyms for
 * @returns {Promise<Array<string>>} - Array of antonym words
 */
async function fetchAntonyms(word) {
    try {
        const response = await fetch(`${DATAMUSE_API}?rel_ant=${encodeURIComponent(word)}&max=10`);
        if (!response.ok) return [];
        
        const data = await response.json();
        return data.map(item => item.word).filter(word => word && word.trim() !== "");
    } catch (error) {
        console.warn("Antonyms fetch error:", error);
        return [];
    }
}

/**
 * Enhance linguistic data by fetching from external APIs if needed
 * This function updates the UI asynchronously after initial display
 * @param {string} word - The searched word
 * @param {Object} wordData - Word data from DictionaryAPI.dev
 * @param {Object} relatedWords - Already extracted related words
 * @param {Object} wordForms - Already extracted word forms
 * @param {Array} idioms - Already extracted idioms
 * @param {string} etymology - Already extracted etymology
 */
async function enhanceLinguisticData(word, wordData, relatedWords, wordForms, idioms, etymology) {
    try {
        // Check if we need to fetch additional data
        const needsWordForms = !Object.values(wordForms).some(form => form !== null);
        const needsSynonyms = !relatedWords.synonyms || relatedWords.synonyms.length === 0;
        const needsAntonyms = !relatedWords.antonyms || relatedWords.antonyms.length === 0;
        const needsIdioms = !idioms || idioms.length === 0;
        const needsEtymology = !etymology || etymology.trim() === "";
        
        // Fetch missing data in parallel
        const [fetchedForms, fetchedSynonyms, fetchedAntonyms, fetchedIdioms, fetchedEtymology] = await Promise.all([
            needsWordForms ? fetchWordForms(word) : Promise.resolve({}),
            needsSynonyms ? fetchSynonyms(word) : Promise.resolve([]),
            needsAntonyms ? fetchAntonyms(word) : Promise.resolve([]),
            needsIdioms ? fetchIdiomsAndPhrases(word) : Promise.resolve([]),
            needsEtymology ? fetchEtymology(word) : Promise.resolve("")
        ]);
        
        // Update word forms if we got new data
        if (needsWordForms && Object.values(fetchedForms).some(form => form !== null)) {
            updateWordFormsDisplay(fetchedForms);
        }
        
        // Update related words if we got new data
        if ((needsSynonyms && fetchedSynonyms.length > 0) || (needsAntonyms && fetchedAntonyms.length > 0)) {
            const updatedRelated = {
                synonyms: needsSynonyms && fetchedSynonyms.length > 0 
                    ? [...(relatedWords.synonyms || []), ...fetchedSynonyms].slice(0, 10)
                    : relatedWords.synonyms || [],
                antonyms: needsAntonyms && fetchedAntonyms.length > 0
                    ? [...(relatedWords.antonyms || []), ...fetchedAntonyms].slice(0, 10)
                    : relatedWords.antonyms || []
            };
            updateRelatedWordsDisplay(updatedRelated);
        }
        
        // Update idioms if we got new data
        if (needsIdioms && fetchedIdioms && fetchedIdioms.length > 0) {
            updateIdiomsDisplay(fetchedIdioms);
        }
        
        // Update etymology if we got new data
        if (needsEtymology && fetchedEtymology && fetchedEtymology.trim() !== "") {
            updateEtymologyDisplay(fetchedEtymology);
        }
    } catch (error) {
        console.warn("Linguistic data enhancement error:", error);
        // Fail silently - don't break the app if enhancement fails
    }
}

/**
 * Update word forms display dynamically
 * @param {Object} wordForms - Word forms object
 */
function updateWordFormsDisplay(wordForms) {
    const formsContainer = document.querySelector(".word-forms-container");
    if (!formsContainer) {
        // Create the section if it doesn't exist
        const definitionCard = document.querySelector(".definition-card");
        if (!definitionCard) return;
        
        const linguisticSection = document.createElement("div");
        linguisticSection.className = "linguistic-section";
        linguisticSection.innerHTML = `
            <h5 class="linguistic-section-title">Other Word Forms</h5>
            <div class="word-forms-container"></div>
        `;
        definitionCard.appendChild(linguisticSection);
        
        const newContainer = linguisticSection.querySelector(".word-forms-container");
        addWordFormsToContainer(newContainer, wordForms);
    } else {
        addWordFormsToContainer(formsContainer, wordForms);
    }
}

/**
 * Add word forms to container
 * @param {HTMLElement} container - Container element
 * @param {Object} wordForms - Word forms object
 */
function addWordFormsToContainer(container, wordForms) {
    const existingForms = new Set(Array.from(container.children).map(el => el.textContent.trim()));
    
    if (wordForms.plural && !existingForms.has(wordForms.plural)) {
        const badge = document.createElement("span");
        badge.className = "word-form-badge";
        badge.setAttribute("data-label", "Plural");
        badge.textContent = wordForms.plural;
        container.appendChild(badge);
    }
    if (wordForms.pastTense && !existingForms.has(wordForms.pastTense)) {
        const badge = document.createElement("span");
        badge.className = "word-form-badge";
        badge.setAttribute("data-label", "Past");
        badge.textContent = wordForms.pastTense;
        container.appendChild(badge);
    }
    if (wordForms.presentParticiple && !existingForms.has(wordForms.presentParticiple)) {
        const badge = document.createElement("span");
        badge.className = "word-form-badge";
        badge.setAttribute("data-label", "Present Participle");
        badge.textContent = wordForms.presentParticiple;
        container.appendChild(badge);
    }
    if (wordForms.comparative && !existingForms.has(wordForms.comparative)) {
        const badge = document.createElement("span");
        badge.className = "word-form-badge";
        badge.setAttribute("data-label", "Comparative");
        badge.textContent = wordForms.comparative;
        container.appendChild(badge);
    }
    if (wordForms.superlative && !existingForms.has(wordForms.superlative)) {
        const badge = document.createElement("span");
        badge.className = "word-form-badge";
        badge.setAttribute("data-label", "Superlative");
        badge.textContent = wordForms.superlative;
        container.appendChild(badge);
    }
}

/**
 * Update related words display dynamically
 * @param {Object} relatedWords - Related words object with synonyms and antonyms
 */
function updateRelatedWordsDisplay(relatedWords) {
    // Find existing related words section
    const linguisticSections = document.querySelectorAll(".linguistic-section");
    let relatedSection = null;
    
    for (const section of linguisticSections) {
        if (section.querySelector(".related-words-container")) {
            relatedSection = section;
            break;
        }
    }
    
    if (!relatedSection) {
        // Create the section if it doesn't exist
        const definitionCard = document.querySelector(".definition-card");
        if (!definitionCard) return;
        
        relatedSection = document.createElement("div");
        relatedSection.className = "linguistic-section";
        relatedSection.innerHTML = `
            <h5 class="linguistic-section-title">Related Words</h5>
        `;
        definitionCard.appendChild(relatedSection);
    }
    
    // Update or create synonyms group
    let synonymsGroup = null;
    const allGroups = relatedSection.querySelectorAll(".related-words-group");
    for (const group of allGroups) {
        const label = group.querySelector(".related-words-label");
        if (label && label.textContent.includes("Synonyms")) {
            synonymsGroup = group;
            break;
        }
    }
    
    if (!synonymsGroup && relatedWords.synonyms && relatedWords.synonyms.length > 0) {
        synonymsGroup = document.createElement("div");
        synonymsGroup.className = "related-words-group";
        synonymsGroup.innerHTML = `
            <span class="related-words-label">Synonyms:</span>
            <div class="related-words-container"></div>
        `;
        relatedSection.appendChild(synonymsGroup);
    }
    
    if (synonymsGroup && relatedWords.synonyms && relatedWords.synonyms.length > 0) {
        const container = synonymsGroup.querySelector(".related-words-container");
        if (container) {
            const existing = new Set(Array.from(container.children).map(el => el.getAttribute("data-word")));
            
            relatedWords.synonyms.forEach(synonym => {
                if (!existing.has(synonym)) {
                    const badge = document.createElement("span");
                    badge.className = "related-word-badge";
                    badge.setAttribute("data-word", synonym);
                    badge.textContent = synonym;
                    badge.addEventListener("click", () => {
                        inpWord.value = synonym;
                        handleSearch();
                    });
                    container.appendChild(badge);
                }
            });
        }
    }
    
    // Update or create antonyms group
    let antonymsGroup = null;
    for (const group of allGroups) {
        const label = group.querySelector(".related-words-label");
        if (label && label.textContent.includes("Antonyms")) {
            antonymsGroup = group;
            break;
        }
    }
    
    if (!antonymsGroup && relatedWords.antonyms && relatedWords.antonyms.length > 0) {
        antonymsGroup = document.createElement("div");
        antonymsGroup.className = "related-words-group";
        antonymsGroup.innerHTML = `
            <span class="related-words-label">Antonyms:</span>
            <div class="related-words-container"></div>
        `;
        relatedSection.appendChild(antonymsGroup);
    }
    
    if (antonymsGroup && relatedWords.antonyms && relatedWords.antonyms.length > 0) {
        const container = antonymsGroup.querySelector(".related-words-container");
        if (container) {
            const existing = new Set(Array.from(container.children).map(el => el.getAttribute("data-word")));
            
            relatedWords.antonyms.forEach(antonym => {
                if (!existing.has(antonym)) {
                    const badge = document.createElement("span");
                    badge.className = "related-word-badge";
                    badge.setAttribute("data-word", antonym);
                    badge.textContent = antonym;
                    badge.addEventListener("click", () => {
                        inpWord.value = antonym;
                        handleSearch();
                    });
                    container.appendChild(badge);
                }
            });
        }
    }
}

/**
 * Update idioms and phrases display dynamically
 * @param {Array<Object>} idioms - Array of idiom objects with phrase and explanation
 */
function updateIdiomsDisplay(idioms) {
    if (!idioms || idioms.length === 0) return;
    
    // Check if idioms section already exists
    let idiomsSection = null;
    const linguisticSections = document.querySelectorAll(".linguistic-section");
    for (const section of linguisticSections) {
        if (section.querySelector(".idioms-list")) {
            idiomsSection = section;
            break;
        }
    }
    
    if (!idiomsSection) {
        // Create the section if it doesn't exist
        const definitionCard = document.querySelector(".definition-card");
        if (!definitionCard) return;
        
        idiomsSection = document.createElement("div");
        idiomsSection.className = "linguistic-section";
        idiomsSection.innerHTML = `
            <h5 class="linguistic-section-title">Idioms & Phrases</h5>
            <ul class="idioms-list"></ul>
        `;
        definitionCard.appendChild(idiomsSection);
    }
    
    const idiomsList = idiomsSection.querySelector(".idioms-list");
    if (!idiomsList) return;
    
    const existing = new Set(Array.from(idiomsList.children).map(el => {
        const phraseEl = el.querySelector(".idiom-phrase");
        return phraseEl ? phraseEl.textContent.trim() : "";
    }));
    
    idioms.forEach(idiom => {
        if (!existing.has(idiom.phrase)) {
            const listItem = document.createElement("li");
            listItem.className = "idiom-item";
            
            const contentDiv = document.createElement("div");
            contentDiv.className = "idiom-content";
            
            const phraseSpan = document.createElement("span");
            phraseSpan.className = "idiom-phrase";
            phraseSpan.textContent = idiom.phrase;
            contentDiv.appendChild(phraseSpan);
            
            if (idiom.explanation && idiom.explanation !== idiom.phrase) {
                const explanationSpan = document.createElement("span");
                explanationSpan.className = "idiom-explanation";
                explanationSpan.textContent = idiom.explanation;
                contentDiv.appendChild(explanationSpan);
            }
            
            listItem.appendChild(contentDiv);
            idiomsList.appendChild(listItem);
        }
    });
}

/**
 * Update etymology display dynamically
 * @param {string} etymologyText - Etymology text to display
 */
function updateEtymologyDisplay(etymologyText) {
    if (!etymologyText || etymologyText.trim() === "") return;
    
    // Check if etymology section already exists
    let etymologySection = document.querySelector("#etymology-section");
    
    if (!etymologySection) {
        // Check for existing etymology section by class
        const linguisticSections = document.querySelectorAll(".linguistic-section");
        for (const section of linguisticSections) {
            if (section.querySelector(".etymology-text")) {
                etymologySection = section;
                etymologySection.id = "etymology-section";
                break;
            }
        }
    }
    
    if (!etymologySection) {
        // Create the section if it doesn't exist
        const definitionCard = document.querySelector(".definition-card");
        if (!definitionCard) return;
        
        etymologySection = document.createElement("div");
        etymologySection.className = "linguistic-section";
        etymologySection.id = "etymology-section";
        etymologySection.innerHTML = `
            <h5 class="linguistic-section-title">Etymology</h5>
            <p class="etymology-text"></p>
        `;
        definitionCard.appendChild(etymologySection);
    }
    
    const etymologyTextEl = etymologySection.querySelector(".etymology-text");
    if (etymologyTextEl) {
        etymologyTextEl.textContent = etymologyText;
        etymologySection.style.display = "block";
        etymologySection.classList.remove("etymology-placeholder");
    }
}

/**
 * Get part of speech from API data (legacy function for backward compatibility)
 * @param {Object} wordData - Word data from API
 * @returns {string} - Part of speech or empty string
 */
function getPartOfSpeech(wordData) {
    const nounMeaning = extractNounMeaning(wordData);
    return getPartOfSpeechFromMeaning(nounMeaning);
}

/**
 * Get word definition from API data (legacy function for backward compatibility)
 * @param {Object} wordData - Word data from API
 * @returns {string} - Definition or empty string
 */
function getDefinition(wordData) {
    const nounMeaning = extractNounMeaning(wordData);
    return getDefinitionFromMeaning(nounMeaning);
}

/**
 * Get word example from API data (legacy function for backward compatibility)
 * @param {Object} wordData - Word data from API
 * @returns {string} - Example sentence or empty string
 */
function getExample(wordData) {
    const nounMeaning = extractNounMeaning(wordData);
    return getExampleFromMeaning(nounMeaning);
}

/**
 * Format video duration from seconds to MM:SS format
 * @param {number} seconds - Duration in seconds
 * @returns {string} - Formatted duration string
 */
function formatDuration(seconds) {
    if (!seconds || seconds === 0) return "";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================
// Tab Management Functions
// ============================================

/**
 * Switch between tabs (Definition, Images, Videos)
 * @param {string} tabName - Name of tab to show ('definition', 'images', 'videos')
 */
function switchTab(tabName) {
    // Hide all tab content
    const definitionContent = document.getElementById("tab-content-definition");
    const imagesContent = document.getElementById("tab-content-images");
    const videosContent = document.getElementById("tab-content-videos");
    
    // Remove active class from all tabs
    const allTabs = document.querySelectorAll(".tab-button");
    allTabs.forEach(tab => tab.classList.remove("active"));
    
    // Hide all content
    if (definitionContent) definitionContent.classList.add("tab-content-hidden");
    if (imagesContent) imagesContent.classList.add("tab-content-hidden");
    if (videosContent) videosContent.classList.add("tab-content-hidden");
    
    // Show selected tab content and activate tab button
    if (tabName === "definition") {
        if (definitionContent) definitionContent.classList.remove("tab-content-hidden");
        const tabBtn = document.getElementById("tab-btn-definition");
        if (tabBtn) tabBtn.classList.add("active");
    } else if (tabName === "images") {
        if (imagesContent) imagesContent.classList.remove("tab-content-hidden");
        const tabBtn = document.getElementById("tab-btn-images");
        if (tabBtn) tabBtn.classList.add("active");
    } else if (tabName === "videos") {
        if (videosContent) videosContent.classList.remove("tab-content-hidden");
        const tabBtn = document.getElementById("tab-btn-videos");
        if (tabBtn) tabBtn.classList.add("active");
    }
}

// ============================================
// Copy to Clipboard Functions
// ============================================

/**
 * Copy definition text to clipboard
 * @param {string} text - Text to copy
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showCopyFeedback();
    } catch (err) {
        console.error("Failed to copy:", err);
        // Fallback for older browsers
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand("copy");
            showCopyFeedback();
        } catch (fallbackErr) {
            console.error("Fallback copy failed:", fallbackErr);
        }
        document.body.removeChild(textArea);
    }
}

/**
 * Show copy feedback tooltip
 */
function showCopyFeedback() {
    const copyBtn = document.getElementById("copy-definition-btn");
    if (!copyBtn) return;
    
    const originalTitle = copyBtn.title;
    copyBtn.title = "Copied!";
    copyBtn.classList.add("copied");
    
    setTimeout(() => {
        copyBtn.title = originalTitle;
        copyBtn.classList.remove("copied");
    }, 2000);
}

/**
 * Get clean definition text (without HTML)
 * @param {string} word - The searched word
 * @param {Object} nounMeaning - Noun meaning object
 * @param {Object} verbMeaning - Verb meaning object
 * @returns {string} - Clean definition text
 */
function getCleanDefinitionText(word, nounMeaning, verbMeaning) {
    let text = `${word}\n\n`;
    
    if (nounMeaning) {
        const nounPartOfSpeech = getPartOfSpeechFromMeaning(nounMeaning);
        const nounDefinition = getDefinitionFromMeaning(nounMeaning);
        const nounExample = getExampleFromMeaning(nounMeaning);
        
        if (nounPartOfSpeech) {
            text += `${nounPartOfSpeech.toUpperCase()}\n`;
        }
        if (nounDefinition) {
            text += `${nounDefinition}\n`;
        }
        if (nounExample) {
            text += `Example: ${nounExample}\n`;
        }
        text += `\n`;
    }
    
    if (verbMeaning) {
        const verbDefinition = getDefinitionFromMeaning(verbMeaning);
        const verbExample = getExampleFromMeaning(verbMeaning);
        
        text += `VERB\n`;
        if (verbDefinition) {
            text += `${verbDefinition}\n`;
        }
        if (verbExample) {
            text += `Example: ${verbExample}\n`;
        }
    }
    
    return text.trim();
}

/**
 * Display word definition results with noun and verb meanings
 * @param {string} searchedWord - The word that was searched
 * @param {Object} data - API response data
 * @param {Array} images - Array of image objects to display
 * @param {Array} videos - Array of video objects to display
 */
function displayResults(searchedWord, data, images = [], videos = []) {
    // Store current search data for tabs and copy functionality
    currentSearchData.word = searchedWord;
    currentSearchData.images = images;
    currentSearchData.videos = videos;
    hideLoadingState();
    
    // Get the first word entry from API response
    const wordData = Array.isArray(data) ? data[0] : data;
    
    if (!wordData) {
        showNoResults();
        return;
    }
    
    // Extract noun and verb meanings separately
    const nounMeaning = extractNounMeaning(wordData);
    const verbMeaning = extractVerbMeaning(wordData);
    
    // Store meanings for copy functionality
    currentSearchData.definition = { nounMeaning, verbMeaning };
    
    // Extract phonetic data
    const phonetic = findPhoneticWithAudio(wordData.phonetics);
    const phoneticText = getPhoneticText(wordData);
    
    // Set audio source (dictionary API audio if available, TTS fallback always available)
    setAudioSource(phonetic, searchedWord);
    const hasDictionaryAudio = phonetic && phonetic.audio;
    const hasTTS = isWebSpeechAPIAvailable();
    const hasAudio = hasDictionaryAudio || hasTTS;
    
    // Check if word is favorited
    const isFavorited = isFavorite(searchedWord);
    
    // Build HTML for results with tabs
    let html = `
        <div class="tabs-container">
            <div class="tabs-header">
                <button class="tab-button active" id="tab-btn-definition" data-tab="definition">
                    Definition
                </button>
                ${images && images.length > 0 ? `
                    <button class="tab-button" id="tab-btn-images" data-tab="images">
                        Images <span class="tab-badge">${images.length}</span>
                    </button>
                ` : ''}
                ${videos && videos.length > 0 ? `
                    <button class="tab-button" id="tab-btn-videos" data-tab="videos">
                        Videos <span class="tab-badge">${videos.length}</span>
                    </button>
                ` : ''}
            </div>
            
            <!-- Definition Tab Content -->
            <div class="tab-content" id="tab-content-definition">
                <div class="definition-card">
                    <div class="word-header">
                        <div class="word-title-wrapper">
                            <h3>${searchedWord}</h3>
                            <button id="favorite-btn" class="favorite-btn ${isFavorited ? 'favorited' : ''}" 
                                    aria-label="${isFavorited ? 'Remove from favorites' : 'Add to favorites'}" 
                                    title="${isFavorited ? 'Remove from favorites' : 'Add to favorites'}">
                                <i class="${isFavorited ? 'fas' : 'far'} fa-star"></i>
                            </button>
                        </div>
                        <div class="word-actions">
                            ${hasAudio ? `
                                <button id="play-sound" aria-label="Play pronunciation" title="Play pronunciation">
                                    <i class="fas fa-volume-up"></i>
                                </button>
                            ` : `
                                <button id="play-sound" disabled aria-label="No audio available" title="No audio available">
                                    <i class="fas fa-volume-mute"></i>
                                </button>
                            `}
                            <button id="copy-definition-btn" class="copy-btn" 
                                    aria-label="Copy definition" title="Copy definition">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                    </div>
    `;
    
    // Add phonetic details if available
    if (phoneticText) {
        html += `<div class="phonetic-details">`;
        html += `<p class="phonetic">${phoneticText}</p>`;
        html += `</div>`;
    }
    
    // Display Noun Meaning Section
    if (nounMeaning) {
        const nounPartOfSpeech = getPartOfSpeechFromMeaning(nounMeaning);
        const nounDefinition = getDefinitionFromMeaning(nounMeaning);
        const nounExample = getExampleFromMeaning(nounMeaning);
        
        html += `<div class="meaning-block">`;
        if (nounPartOfSpeech) {
            html += `<span class="part-of-speech-badge noun">${nounPartOfSpeech}</span>`;
        }
        
        if (nounDefinition) {
            html += `<p class="word-meaning">${nounDefinition}</p>`;
        }
        
        if (nounExample) {
            html += `<p class="word-example">${nounExample}</p>`;
        }
        html += `</div>`;
    }
    
    // Display Verb Meaning Section (if verb meaning exists)
    if (verbMeaning) {
        const verbPartOfSpeech = getPartOfSpeechFromMeaning(verbMeaning);
        const verbDefinition = getDefinitionFromMeaning(verbMeaning);
        const verbExample = getExampleFromMeaning(verbMeaning);
        
        // Add divider between noun and verb sections
        html += `<div class="meaning-divider"></div>`;
        
        // Verb section header
        html += `<div class="meaning-block verb-block">`;
        html += `<span class="part-of-speech-badge verb">Verb</span>`;
        
        if (verbDefinition) {
            html += `<p class="word-meaning">${verbDefinition}</p>`;
        }
        
        if (verbExample) {
            html += `<p class="word-example">${verbExample}</p>`;
        }
        html += `</div>`;
    }
    
    // Get all examples from all meanings
    const allExamples = getAllExamples(wordData);
    
    // Extract word forms from dictionary API (basic extraction)
    const wordForms = extractWordForms(wordData);
    
    // Extract related words from dictionary API
    const relatedWords = extractRelatedWords(wordData);
    
    // Extract idioms and phrases from dictionary API
    const idioms = extractIdiomsAndPhrases(wordData, searchedWord);
    
    // Extract etymology from dictionary API
    const etymology = extractEtymology(wordData);
    
    // Display Other Word Forms Section (if available)
    const hasWordForms = Object.values(wordForms).some(form => form !== null);
    if (hasWordForms) {
        html += `<div class="linguistic-section">`;
        html += `<h5 class="linguistic-section-title">Other Word Forms</h5>`;
        html += `<div class="word-forms-container">`;
        
        if (wordForms.plural) {
            html += `<span class="word-form-badge" data-label="Plural">${wordForms.plural}</span>`;
        }
        if (wordForms.pastTense) {
            html += `<span class="word-form-badge" data-label="Past">${wordForms.pastTense}</span>`;
        }
        if (wordForms.pastParticiple) {
            html += `<span class="word-form-badge" data-label="Past Participle">${wordForms.pastParticiple}</span>`;
        }
        if (wordForms.presentParticiple) {
            html += `<span class="word-form-badge" data-label="Present Participle">${wordForms.presentParticiple}</span>`;
        }
        if (wordForms.thirdPerson) {
            html += `<span class="word-form-badge" data-label="3rd Person">${wordForms.thirdPerson}</span>`;
        }
        if (wordForms.comparative) {
            html += `<span class="word-form-badge" data-label="Comparative">${wordForms.comparative}</span>`;
        }
        if (wordForms.superlative) {
            html += `<span class="word-form-badge" data-label="Superlative">${wordForms.superlative}</span>`;
        }
        
        html += `</div>`;
        html += `</div>`;
    }
    
    // Display Example Sentences Section (if available)
    if (allExamples && allExamples.length > 0) {
        html += `<div class="linguistic-section">`;
        html += `<h5 class="linguistic-section-title">Example Sentences</h5>`;
        html += `<ul class="example-sentences-list">`;
        
        // Show at least 2 examples, up to 5
        allExamples.slice(0, 5).forEach(example => {
            html += `<li class="example-sentence">${example}</li>`;
        });
        
        html += `</ul>`;
        html += `</div>`;
    }
    
    // Display Related Words Section (if available)
    const hasRelatedWords = (relatedWords.synonyms && relatedWords.synonyms.length > 0) || 
                           (relatedWords.antonyms && relatedWords.antonyms.length > 0);
    if (hasRelatedWords) {
        html += `<div class="linguistic-section">`;
        html += `<h5 class="linguistic-section-title">Related Words</h5>`;
        
        if (relatedWords.synonyms && relatedWords.synonyms.length > 0) {
            html += `<div class="related-words-group">`;
            html += `<span class="related-words-label">Synonyms:</span>`;
            html += `<div class="related-words-container">`;
            relatedWords.synonyms.slice(0, 10).forEach(synonym => {
                html += `<span class="related-word-badge" data-word="${synonym}">${synonym}</span>`;
            });
            html += `</div>`;
            html += `</div>`;
        }
        
        if (relatedWords.antonyms && relatedWords.antonyms.length > 0) {
            html += `<div class="related-words-group">`;
            html += `<span class="related-words-label">Antonyms:</span>`;
            html += `<div class="related-words-container">`;
            relatedWords.antonyms.slice(0, 10).forEach(antonym => {
                html += `<span class="related-word-badge" data-word="${antonym}">${antonym}</span>`;
            });
            html += `</div>`;
            html += `</div>`;
        }
        
        html += `</div>`;
    }
    
    // Display Idioms & Phrases Section (if available)
    if (idioms && idioms.length > 0) {
        html += `<div class="linguistic-section">`;
        html += `<h5 class="linguistic-section-title">Idioms & Phrases</h5>`;
        html += `<ul class="idioms-list">`;
        
        idioms.slice(0, 6).forEach(idiom => {
            html += `<li class="idiom-item">`;
            html += `<div class="idiom-content">`;
            html += `<span class="idiom-phrase">${idiom.phrase}</span>`;
            if (idiom.explanation && idiom.explanation !== idiom.phrase) {
                html += `<span class="idiom-explanation">${idiom.explanation}</span>`;
            }
            html += `</div>`;
            html += `</li>`;
        });
        
        html += `</ul>`;
        html += `</div>`;
    }
    
    // Display Etymology Section (only if etymology is available)
    // Will be enhanced asynchronously if not found initially
    if (etymology && etymology.trim() !== "") {
        html += `<div class="linguistic-section" id="etymology-section">`;
        html += `<h5 class="linguistic-section-title">Etymology</h5>`;
        html += `<p class="etymology-text">${etymology}</p>`;
        html += `</div>`;
    }
    
    html += `</div>`; // Close definition-card
    html += `</div>`; // Close tab-content-definition
    
    // Display Related Images Section (limit to 3 initially) - Card-based
    if (images && images.length > 0) {
        html += `<div class="tab-content tab-content-hidden" id="tab-content-images">`;
        const initialImageCount = Math.min(3, images.length);
        const hasMoreImages = images.length > initialImageCount;
        
        html += `<div class="media-card">`;
        html += `<div class="media-header">`;
        html += `<h4 class="media-title">Related Images</h4>`;
        html += `</div>`;
        html += `<div class="images-grid" id="images-grid">`;
        
        images.slice(0, initialImageCount).forEach((image, index) => {
            html += `
                <div class="image-card">
                    <img src="${image.url}" alt="${image.alt}" loading="lazy" onerror="this.style.display='none';" />
                </div>
            `;
        });
        
        html += `</div>`;
        
        // Show more/less toggle for images
        if (hasMoreImages) {
            html += `<div class="media-toggle-container">`;
            html += `<button class="media-toggle-btn" id="toggle-images" data-expanded="false">Show More Images</button>`;
            html += `<div class="images-grid images-grid-hidden" id="images-grid-more">`;
            images.slice(initialImageCount).forEach((image, index) => {
                html += `
                    <div class="image-card">
                        <img src="${image.url}" alt="${image.alt}" loading="lazy" onerror="this.style.display='none';" />
                    </div>
                `;
            });
            html += `</div>`;
            html += `</div>`;
        }
        
        // Attribution
        html += `<p class="media-attribution">Media provided by <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">Pexels</a></p>`;
        html += `</div>`; // Close media-card
        html += `</div>`; // Close tab-content-images
    }
    
    // Display Related Videos Section (limit to 2 initially) - Card-based
    if (videos && videos.length > 0) {
        html += `<div class="tab-content tab-content-hidden" id="tab-content-videos">`;
        const initialVideoCount = Math.min(2, videos.length);
        const hasMoreVideos = videos.length > initialVideoCount;
        
        html += `<div class="media-card">`;
        html += `<div class="media-header">`;
        html += `<h4 class="media-title">Related Videos</h4>`;
        html += `</div>`;
        html += `<div class="videos-grid" id="videos-grid">`;
        
        videos.slice(0, initialVideoCount).forEach((video, index) => {
            html += `
                <div class="video-card">
                    <video controls preload="metadata" poster="${video.thumbnail || ''}">
                        <source src="${video.url}" type="video/mp4">
                        Your browser does not support the video tag.
                    </video>
                    <p class="video-duration">${video.duration ? formatDuration(video.duration) : ''}</p>
                </div>
            `;
        });
        
        html += `</div>`;
        
        // Show more/less toggle for videos
        if (hasMoreVideos) {
            html += `<div class="media-toggle-container">`;
            html += `<button class="media-toggle-btn" id="toggle-videos" data-expanded="false">Show More Videos</button>`;
            html += `<div class="videos-grid videos-grid-hidden" id="videos-grid-more">`;
            videos.slice(initialVideoCount).forEach((video, index) => {
                html += `
                    <div class="video-card">
                        <video controls preload="metadata" poster="${video.thumbnail || ''}">
                            <source src="${video.url}" type="video/mp4">
                            Your browser does not support the video tag.
                        </video>
                        <p class="video-duration">${video.duration ? formatDuration(video.duration) : ''}</p>
                    </div>
                `;
            });
            html += `</div>`;
            html += `</div>`;
        }
        
        // Attribution
        html += `<p class="media-attribution">Media provided by <a href="https://www.pexels.com" target="_blank" rel="noopener noreferrer">Pexels</a></p>`;
        html += `</div>`; // Close media-card
        html += `</div>`; // Close tab-content-videos
    }
    
    html += `</div>`; // Close tabs-container
    
    result.innerHTML = html;
    
    // Attach event listener to play button if audio is available
    const playButton = document.getElementById("play-sound");
    if (playButton && hasAudio) {
        playButton.addEventListener("click", playSound);
    }
    
    // Attach favorite button
    const favoriteBtn = document.getElementById("favorite-btn");
    if (favoriteBtn) {
        favoriteBtn.addEventListener("click", () => {
            toggleFavorite(searchedWord);
        });
    }
    
    // Attach copy definition button
    const copyBtn = document.getElementById("copy-definition-btn");
    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            const definitionText = getCleanDefinitionText(searchedWord, nounMeaning, verbMeaning);
            copyToClipboard(definitionText);
        });
    }
    
    // Attach tab buttons
    const tabButtons = document.querySelectorAll(".tab-button");
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const tabName = btn.getAttribute("data-tab");
            switchTab(tabName);
        });
    });
    
    // Attach click listeners to related word badges
    const relatedWordBadges = document.querySelectorAll(".related-word-badge");
    relatedWordBadges.forEach(badge => {
        badge.addEventListener("click", () => {
            const word = badge.getAttribute("data-word");
            if (word) {
                inpWord.value = word;
                handleSearch();
            }
        });
    });
    
    // Fetch additional linguistic data asynchronously (word forms, synonyms, antonyms, idioms, etymology)
    // This enhances the display without blocking the main results
    enhanceLinguisticData(searchedWord, wordData, relatedWords, wordForms, idioms, etymology);
    
    // Attach toggle buttons for images and videos
    const toggleImagesBtn = document.getElementById("toggle-images");
    if (toggleImagesBtn) {
        toggleImagesBtn.addEventListener("click", () => {
            const moreGrid = document.getElementById("images-grid-more");
            const isExpanded = toggleImagesBtn.getAttribute("data-expanded") === "true";
            
            if (isExpanded) {
                moreGrid.classList.add("images-grid-hidden");
                toggleImagesBtn.textContent = "Show More Images";
                toggleImagesBtn.setAttribute("data-expanded", "false");
            } else {
                moreGrid.classList.remove("images-grid-hidden");
                toggleImagesBtn.textContent = "Show Less Images";
                toggleImagesBtn.setAttribute("data-expanded", "true");
            }
        });
    }
    
    const toggleVideosBtn = document.getElementById("toggle-videos");
    if (toggleVideosBtn) {
        toggleVideosBtn.addEventListener("click", () => {
            const moreGrid = document.getElementById("videos-grid-more");
            const isExpanded = toggleVideosBtn.getAttribute("data-expanded") === "true";
            
            if (isExpanded) {
                moreGrid.classList.add("videos-grid-hidden");
                toggleVideosBtn.textContent = "Show More Videos";
                toggleVideosBtn.setAttribute("data-expanded", "false");
            } else {
                moreGrid.classList.remove("videos-grid-hidden");
                toggleVideosBtn.textContent = "Show Less Videos";
                toggleVideosBtn.setAttribute("data-expanded", "true");
            }
        });
    }
    
    // Add word to search history
    addToSearchHistory(searchedWord);
}

// ============================================
// Main Search Function
// ============================================

/**
 * Handle word search process
 * Validates input, fetches data from API, and displays results
 */
async function handleSearch() {
    // Validate and trim input
    const word = validateInput(inpWord.value);
    
    if (!word) {
        showEmptyInput();
        return;
    }
    
    // Show loading state and disable button
    showLoadingState();
    
    try {
        // Fetch word definition from dictionary API
        const data = await fetchWordDefinition(word);
        
        if (!data) {
            showNoResults();
            return;
        }
        
        // Fetch related images and videos (non-blocking - won't break dictionary if it fails)
        let images = [];
        let videos = [];
        
        try {
            // Fetch images and videos in parallel for better performance
            [images, videos] = await Promise.all([
                fetchWordImages(word).catch(err => {
                    console.warn("Image fetch failed:", err);
                    return [];
                }),
                fetchWordVideos(word).catch(err => {
                    console.warn("Video fetch failed:", err);
                    return [];
                })
            ]);
        } catch (error) {
            // Log but don't break dictionary functionality
            console.warn("Media fetch error:", error);
        }
        
        // Display results with word definition, images, and videos
        displayResults(word, data, images, videos);
        
    } catch (error) {
        console.error("Search error:", error);
        showApiError();
    }
}

// ============================================
// Event Listeners
// ============================================

/**
 * Initialize all event listeners
 */
function initializeEventListeners() {
    // Search button click
    searchBtn.addEventListener("click", handleSearch);
    
    // Enter key press in input field
    inpWord.addEventListener("keypress", (e) => {
        if (e.key === "Enter" && !searchBtn.disabled) {
            handleSearch();
        }
    });
    
    // Theme toggle
    themeToggle.addEventListener("click", toggleTheme);
    
    // Clear result when input is cleared
    inpWord.addEventListener("input", (e) => {
        if (!e.target.value.trim()) {
            result.innerHTML = "";
            result.className = "result";
        }
    });
}

// ============================================
// Application Initialization
// ============================================

/**
 * Initialize the application
 * Sets up theme, event listeners, empty state, and search history
 */
function init() {
    // Initialize theme from localStorage
    initializeTheme();
    
    // Set up all event listeners
    initializeEventListeners();
    
    // Display empty state on initial load
    showEmptyState();
    
    // Display search history if available
    displaySearchHistory();
    
    // Display favorites if available
    displayFavorites();
}

// Start the application when DOM is loaded
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
} else {
    init();
}
