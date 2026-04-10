<template>
  <div class="container">
    <h1>英文發音跟讀練習</h1>

    <!-- ========== 載入中 ========== -->
    <div v-if="isLoading" class="sentence-card loading" style="text-align: center; padding: 40px;">
      <p style="font-size: 18px; color: #4b5563;">載入句庫中... (Loading...)</p>
    </div>

    <template v-else>
      <!-- ========== 分類標籤列 ========== -->
      <div class="category-bar">
        <button
          v-for="cat in categories"
          :key="cat"
          :class="['category-tag', { active: selectedCategory === cat }]"
          @click="selectCategory(cat)"
        >
          {{ cat }}
        </button>
      </div>

      <!-- ========== 句子卡片 ========== -->
      <div class="sentence-card">
        <!-- TTS 播放列 -->
        <div class="tts-bar">
          <button
            @click="toggleSpeak"
            class="icon-btn speak-btn"
            :class="{ speaking: isSpeaking }"
            :disabled="isInputEmpty"
            title="播放示範朗讀 (Enter)"
          >
            <span v-if="!isSpeaking">🔊</span>
            <span v-else>⏹️</span>
          </button>
          <div class="speed-control">
            <label for="speed-slider">語速</label>
            <input
              id="speed-slider"
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              v-model.number="speechRate"
            />
            <span class="speed-value">{{ speechRate.toFixed(1) }}x</span>
          </div>
        </div>

        <!-- ====== Substitution Drill: Inline Toggle 展示區 ====== -->
        <div v-if="isPatternMode" class="constructed-display">
          <div class="pattern-badge">🔄 句型替換模式 <span class="pattern-hint">— 點擊藍色詞彙切換</span></div>
          <p class="constructed-sentence">
            <template v-for="(seg, idx) in parsedSegments" :key="idx">
              <span v-if="seg.type === 'text'" class="seg-text">{{ seg.value }}</span>
              <button
                v-else
                class="seg-slot"
                @click="nextVariation(seg.slotName)"
                :title="`點擊切換 ${seg.slotName} (${slotOptionCount(seg.slotName)} 個選項)`"
              >
                {{ seg.value }}
              </button>
            </template>
          </p>
        </div>

        <div class="textarea-wrapper">
          <textarea
            ref="sentenceInput"
            v-model="currentSentence"
            class="sentence-input"
            :class="{ 'readonly-pattern': isPatternMode }"
            :placeholder="isPatternMode ? '' : '請輸入或貼上您想要練習的英文句子...'"
            :readonly="isPatternMode"
            rows="3"
          ></textarea>
          <!-- 清空按鈕（僅非模板模式顯示） -->
          <button
            v-if="currentSentence && !isPatternMode"
            @click="clearSentence"
            class="icon-btn clear-btn"
            title="清除內容"
          >
            ✖
          </button>
        </div>

        <!-- 單詞點讀：點擊任意單詞聽發音 -->
        <div v-if="sentenceWords.length > 0" class="word-chips">
          <span class="word-chips-label">💡 點擊單詞聽發音：</span>
          <div class="word-chips-list">
            <button
              v-for="(word, idx) in sentenceWords"
              :key="idx"
              :class="['word-chip', { 'word-speaking': speakingWord === idx }]"
              @click="speakWord(word, idx)"
              :title="`點擊朗讀 '${word}'`"
            >
              {{ word }}
            </button>
          </div>
        </div>

        <!-- 翻譯 -->
        <div class="translation-section">
          <button
            v-if="!translatedText"
            @click="handleTranslate"
            class="translate-btn"
            :disabled="isTranslating || isInputEmpty"
          >
            {{ isTranslating ? '翻譯中...' : '顯示翻譯' }}
          </button>
          <div v-else class="translation-result fade-in">
            {{ translatedText }}
          </div>
        </div>
      </div>

      <!-- ========== 控制按鈕 ========== -->
      <div class="controls-group">
        <button @click="generateRandomSentence" class="action-btn next-btn" title="隨機產生預設句型 (→)">
          隨機抽一句
        </button>
        <button
          v-if="!isRecording"
          @click="startRecording"
          class="action-btn record-btn"
          :disabled="isInputEmpty"
          title="開始錄音 (空白鍵)"
        >
          開始錄音
        </button>
        <button
          v-else
          @click="stopRecording"
          class="action-btn stop-btn"
          title="停止錄音 (空白鍵)"
        >
          停止錄音
        </button>
      </div>

      <!-- ========== 當前結果：差異對比 + 分數 ========== -->
      <div v-if="recognizedText || pronunciationScore !== null" class="score-card fade-in">
        <div class="recognized-text">
          <span class="label">您說了：</span>
          "{{ recognizedText }}"
        </div>

        <!-- 逐字差異高亮 -->
        <div v-if="diffResult.length > 0" class="diff-display">
          <span class="label">逐字對比：</span>
          <div class="diff-words">
            <span
              v-for="(token, idx) in diffResult"
              :key="idx"
              :class="['diff-word', 'diff-' + token.status]"
              :title="diffTooltip(token)"
            >
              {{ token.word }}
            </span>
          </div>
          <div class="diff-legend">
            <span class="legend-item"><span class="dot dot-correct"></span>正確</span>
            <span class="legend-item"><span class="dot dot-missing"></span>漏掉</span>
            <span class="legend-item"><span class="dot dot-extra"></span>多說</span>
          </div>
        </div>

        <!-- 分數環 -->
        <div v-if="pronunciationScore !== null" :class="['score-circle', scoreClass]">
          <div class="score-number">{{ pronunciationScore }}<span class="percent">%</span></div>
          <div class="score-label">{{ scoreFeedback }}</div>
        </div>
        <div v-else-if="isRecording" class="recognizing-msg">
          正在聆聽並辨識中...
        </div>
      </div>

      <!-- ========== 錄音播放器 ========== -->
      <div v-if="audioUrl" class="audio-player fade-in">
        <p class="audio-label">您的發音錄音：</p>
        <audio :src="audioUrl" controls></audio>
      </div>

      <!-- ========== 上一次結果（重錄比較） ========== -->
      <div v-if="previousResult" class="previous-card fade-in">
        <h3 class="previous-title">📋 上一次錄音</h3>
        <div class="previous-body">
          <div class="previous-text">
            <span class="label">說了：</span>"{{ previousResult.recognizedText }}"
          </div>
          <div :class="['score-circle', 'score-small', previousScoreClass]">
            <div class="score-number">{{ previousResult.score }}<span class="percent">%</span></div>
          </div>
          <div v-if="previousResult.audioUrl" class="previous-audio">
            <audio :src="previousResult.audioUrl" controls></audio>
          </div>
        </div>
      </div>

      <!-- ========== 快速鍵提示 ========== -->
      <div class="shortcut-hint">
        <span>⌨️ 快速鍵：</span>
        <kbd>空白鍵</kbd> 錄音/停止 &nbsp;
        <kbd>Enter</kbd> 播放示範 &nbsp;
        <kbd>→</kbd> 下一句
      </div>
    </template>
  </div>
</template>

<script>
export default {
  data() {
    return {
      // Sentence data
      sentences: [],
      isLoading: true,
      currentSentence: '',
      // Categories
      categories: ['全部'],
      selectedCategory: '全部',
      // Translation
      translatedText: '',
      isTranslating: false,
      // Recording
      isRecording: false,
      audioUrl: null,
      recognizedText: '',
      pronunciationScore: null,
      // TTS
      isSpeaking: false,
      speechRate: 1.0,
      speakingWord: null,
      // Diff
      diffResult: [],
      // Previous result (re-record comparison)
      previousResult: null,
      // Substitution Drill
      activePattern: null,
      slotSelections: {}
    };
  },
  computed: {
    // ─── Substitution Drill computed ────────────────
    isPatternMode() {
      return !!this.activePattern;
    },
    currentConstructedSentence() {
      if (!this.activePattern) return null;
      let result = this.activePattern.base_pattern;
      const slots = this.activePattern.slots;
      for (const [slotName, options] of Object.entries(slots)) {
        const idx = this.slotSelections[slotName] ?? 0;
        result = result.replace(`{${slotName}}`, options[idx]);
      }
      return result;
    },
    effectiveSentence() {
      return this.currentConstructedSentence || this.currentSentence;
    },
    parsedSegments() {
      if (!this.activePattern) return [];
      const pattern = this.activePattern.base_pattern;
      const slots = this.activePattern.slots;
      const segments = [];
      const regex = /\{(\w+)\}/g;
      let lastIndex = 0;
      let match;
      while ((match = regex.exec(pattern)) !== null) {
        // Text before this slot
        if (match.index > lastIndex) {
          segments.push({ type: 'text', value: pattern.slice(lastIndex, match.index) });
        }
        const slotName = match[1];
        const idx = this.slotSelections[slotName] ?? 0;
        const options = slots[slotName] || [];
        segments.push({
          type: 'slot',
          slotName,
          value: options[idx] || slotName
        });
        lastIndex = regex.lastIndex;
      }
      // Trailing text
      if (lastIndex < pattern.length) {
        segments.push({ type: 'text', value: pattern.slice(lastIndex) });
      }
      return segments;
    },
    // ─── Original computed (updated) ──────────────────
    isInputEmpty() {
      if (this.activePattern) return false;
      return !this.currentSentence || !this.currentSentence.trim();
    },
    sentenceWords() {
      const src = this.effectiveSentence;
      if (!src || !src.trim()) return [];
      return src.trim().split(/\s+/);
    },
    filteredSentences() {
      if (this.selectedCategory === '全部') return this.sentences;
      return this.sentences.filter((s) => s.category === this.selectedCategory);
    },
    scoreClass() {
      if (this.pronunciationScore === null) return '';
      if (this.pronunciationScore >= 80) return 'score-excellent';
      if (this.pronunciationScore >= 50) return 'score-good';
      return 'score-needs-work';
    },
    previousScoreClass() {
      if (!this.previousResult) return '';
      if (this.previousResult.score >= 80) return 'score-excellent';
      if (this.previousResult.score >= 50) return 'score-good';
      return 'score-needs-work';
    },
    scoreFeedback() {
      if (this.pronunciationScore === null) return '';
      if (this.pronunciationScore >= 80) return '太棒了！';
      if (this.pronunciationScore >= 50) return '再接再厲！';
      return '再試一次！';
    }
  },
  watch: {
    currentSentence() {
      this.resetSlotDependentState();
    },
    slotSelections: {
      deep: true,
      handler() {
        // When slot selection changes, sync the textarea and clear results
        if (this.activePattern && this.currentConstructedSentence) {
          this.currentSentence = this.currentConstructedSentence;
        }
        this.translatedText = '';
        this.recognizedText = '';
        this.pronunciationScore = null;
        this.diffResult = [];
      }
    }
  },
  mounted() {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.speechRecognition = null;

    this.fetchSentences();
    this.initSpeechRecognition();

    // 全域鍵盤快速鍵
    this._handleKeyDown = this.handleKeyDown.bind(this);
    window.addEventListener('keydown', this._handleKeyDown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this._handleKeyDown);
    if (this.isSpeaking) window.speechSynthesis.cancel();
  },
  methods: {
    // ─── Keyboard shortcuts ───────────────────────────
    handleKeyDown(e) {
      // Don't intercept when typing in textarea
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.isRecording ? this.stopRecording() : this.startRecording();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        this.toggleSpeak();
      } else if (e.code === 'ArrowRight' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        this.generateRandomSentence();
      }
    },

    // ─── TTS ──────────────────────────────────────────
    toggleSpeak() {
      if (this.isInputEmpty) return;
      if (this.isSpeaking) {
        this.stopSpeaking();
      } else {
        this.speakSentence();
      }
    },
    speakSentence() {
      if (this.isInputEmpty) return;
      window.speechSynthesis.cancel(); // Reset any queued

      const utterance = new SpeechSynthesisUtterance(this.effectiveSentence.trim());
      utterance.lang = 'en-US';
      utterance.rate = this.speechRate;

      utterance.onstart = () => { this.isSpeaking = true; };
      utterance.onend = () => { this.isSpeaking = false; };
      utterance.onerror = () => { this.isSpeaking = false; };

      window.speechSynthesis.speak(utterance);
    },
    stopSpeaking() {
      window.speechSynthesis.cancel();
      this.isSpeaking = false;
      this.speakingWord = null;
    },
    speakWord(word, idx) {
      window.speechSynthesis.cancel();
      this.speakingWord = idx;

      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = Math.max(0.5, this.speechRate - 0.2); // slightly slower for single words

      utterance.onend = () => { this.speakingWord = null; };
      utterance.onerror = () => { this.speakingWord = null; };

      window.speechSynthesis.speak(utterance);
    },

    // ─── Categories ───────────────────────────────────
    selectCategory(cat) {
      this.selectedCategory = cat;
      this.generateRandomSentence();
    },

    // ─── Translation ──────────────────────────────────
    async handleTranslate() {
      if (this.isTranslating || this.translatedText || this.isInputEmpty) return;
      this.isTranslating = true;
      this.translatedText = await translateSentence(this.effectiveSentence.trim());
      this.isTranslating = false;
    },

    // ─── Sentence library ─────────────────────────────
    async fetchSentences() {
      try {
        const response = await fetch('/sentence_library.json');
        this.sentences = await response.json();
        // Extract unique categories
        const cats = [...new Set(this.sentences.map((s) => s.category).filter(Boolean))];
        this.categories = ['全部', ...cats];
        this.isLoading = false;
        if (this.sentences.length > 0) {
          this.generateRandomSentence();
        }
      } catch (error) {
        console.error('Failed to fetch sentences:', error);
        this.isLoading = false;
      }
    },
    generateRandomSentence() {
      const pool = this.filteredSentences;
      if (pool.length === 0) return;
      const randomIndex = Math.floor(Math.random() * pool.length);
      const item = pool[randomIndex];

      if (item.base_pattern && item.slots) {
        // Template sentence → activate pattern mode
        if (this.activePattern && this.activePattern.id === item.id && pool.length > 1) {
          this.generateRandomSentence();
          return;
        }
        this.activePattern = item;
        // Initialize all slot selections to 0
        const selections = {};
        for (const slotName of Object.keys(item.slots)) {
          selections[slotName] = 0;
        }
        this.slotSelections = selections;
        // Sync textarea with initial constructed sentence
        this.$nextTick(() => {
          this.currentSentence = this.currentConstructedSentence || '';
        });
      } else {
        // Plain text sentence
        const nextSentence = item.text;
        if (nextSentence === this.currentSentence && pool.length > 1) {
          this.generateRandomSentence();
          return;
        }
        this.activePattern = null;
        this.slotSelections = {};
        this.currentSentence = nextSentence;
      }
    },
    clearSentence() {
      this.activePattern = null;
      this.slotSelections = {};
      this.currentSentence = '';
    },
    // ─── Substitution Drill methods ──────────────────
    nextVariation(slotName) {
      if (!this.activePattern || !this.activePattern.slots[slotName]) return;
      const options = this.activePattern.slots[slotName];
      const currentIdx = this.slotSelections[slotName] ?? 0;
      const nextIdx = (currentIdx + 1) % options.length;
      this.slotSelections = { ...this.slotSelections, [slotName]: nextIdx };
    },
    slotOptionCount(slotName) {
      if (!this.activePattern || !this.activePattern.slots[slotName]) return 0;
      return this.activePattern.slots[slotName].length;
    },
    resetSlotDependentState() {
      this.audioUrl = null;
      this.translatedText = '';
      this.recognizedText = '';
      this.pronunciationScore = null;
      this.diffResult = [];
      this.previousResult = null;
    },

    // ─── Speech Recognition ──────────────────────────
    initSpeechRecognition() {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        console.warn('此瀏覽器不支援 Web Speech API。');
        return;
      }

      this.speechRecognition = new SpeechRecognition();
      this.speechRecognition.continuous = false;
      this.speechRecognition.interimResults = false;
      this.speechRecognition.lang = 'en-US';

      this.speechRecognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const target = this.effectiveSentence;
        this.recognizedText = transcript;
        this.pronunciationScore = calculateScore(target, transcript);
        this.diffResult = diffWords(target, transcript);

        // Save to history
        const matchedSentence = this.sentences.find((s) => s.text === target || s.id === this.activePattern?.id);
        savePracticeRecord({
          sentence: target,
          recognizedText: transcript,
          score: this.pronunciationScore,
          category: matchedSentence?.category || '自訂'
        });
      };

      this.speechRecognition.onerror = (event) => {
        console.error('語音辨識發生錯誤: ', event.error);
      };
    },

    // ─── Recording ────────────────────────────────────
    async startRecording() {
      if (this.isInputEmpty || this.isRecording) return;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        this.mediaRecorder = new MediaRecorder(stream);
        this.audioChunks = [];

        // Save previous result for comparison
        if (this.recognizedText && this.pronunciationScore !== null) {
          this.previousResult = {
            recognizedText: this.recognizedText,
            score: this.pronunciationScore,
            audioUrl: this.audioUrl
          };
        }

        // Reset current
        this.recognizedText = '';
        this.pronunciationScore = null;
        this.diffResult = [];
        this.audioUrl = null;

        this.mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) this.audioChunks.push(event.data);
        };

        this.mediaRecorder.onstop = () => {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          this.audioUrl = URL.createObjectURL(audioBlob);
          stream.getTracks().forEach((track) => track.stop());
        };

        // Launch speech recognition
        if (this.speechRecognition) {
          try { this.speechRecognition.start(); } catch (e) {
            console.warn('Speech recognition may be already running.', e);
          }
        }

        this.mediaRecorder.start();
        this.isRecording = true;
      } catch (err) {
        console.error('無法存取麥克風：', err);
        alert('無法存取麥克風，請確認是否已授權瀏覽器使用麥克風。');
      }
    },
    stopRecording() {
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }
      if (this.speechRecognition) {
        try { this.speechRecognition.stop(); } catch (e) { /* noop */ }
      }
      this.isRecording = false;
    },

    // ─── Diff helpers ─────────────────────────────────
    diffTooltip(token) {
      if (token.status === 'correct') return '✅ 正確';
      if (token.status === 'missing') return '❌ 漏掉此字';
      if (token.status === 'extra') return '⚠️ 多說的字';
      return '';
    }
  }
};
</script>

<style scoped>
/* ─── Layout ─────────────────────────────────────── */
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  font-family: 'Inter', 'Roboto', Arial, sans-serif;
  background: linear-gradient(135deg, #f0f4ff 0%, #fafbff 50%, #f5f0ff 100%);
  padding: 30px 20px 80px;
}

h1 {
  color: #1e293b;
  margin-bottom: 24px;
  font-size: 2rem;
  letter-spacing: -0.5px;
}

/* ─── Category Bar ───────────────────────────────── */
.category-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
  margin-bottom: 24px;
  max-width: 640px;
}

.category-tag {
  background: white;
  border: 1.5px solid #e2e8f0;
  color: #64748b;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.category-tag:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.category-tag.active {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: white;
  border-color: transparent;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.3);
}

/* ─── Sentence Card ──────────────────────────────── */
.sentence-card {
  background: white;
  padding: 28px;
  border-radius: 20px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.06);
  margin-bottom: 24px;
  min-width: 380px;
  max-width: 620px;
  width: 100%;
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;
  border: 1px solid rgba(0, 0, 0, 0.04);
}

/* ─── TTS Bar ────────────────────────────────────── */
.tts-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f1f5f9;
}

.speak-btn {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  border: none;
  color: white;
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  box-shadow: 0 3px 10px rgba(59, 130, 246, 0.25);
  flex-shrink: 0;
}

.speak-btn:hover:not(:disabled) {
  transform: scale(1.08);
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35);
}

.speak-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.speak-btn.speaking {
  animation: speakPulse 1s infinite;
}

@keyframes speakPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.5); }
  50% { box-shadow: 0 0 0 8px rgba(99, 102, 241, 0); }
}

.speed-control {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #94a3b8;
}

.speed-control label {
  font-weight: 500;
  white-space: nowrap;
}

.speed-control input[type="range"] {
  width: 90px;
  accent-color: #6366f1;
  cursor: pointer;
}

.speed-value {
  font-weight: 600;
  color: #6366f1;
  min-width: 32px;
  text-align: center;
}

/* ─── Textarea ───────────────────────────────────── */
.textarea-wrapper {
  position: relative;
  width: 100%;
  margin-bottom: 18px;
}

.sentence-input {
  width: 100%;
  font-size: 21px;
  font-weight: 500;
  color: #1e293b;
  line-height: 1.5;
  padding: 14px 40px 14px 18px;
  border: 2px solid #e5e7eb;
  border-radius: 14px;
  background-color: #fafbfc;
  resize: vertical;
  min-height: 110px;
  box-sizing: border-box;
  transition: border-color 0.2s, box-shadow 0.2s;
  font-family: inherit;
}

.sentence-input:focus {
  outline: none;
  border-color: #818cf8;
  background-color: #fff;
  box-shadow: 0 0 0 3px rgba(129, 140, 248, 0.15);
}

.clear-btn {
  position: absolute;
  top: 14px;
  right: 14px;
  background: transparent;
  border: none;
  color: #9ca3af;
  font-size: 15px;
  cursor: pointer;
  padding: 4px;
  border-radius: 50%;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.clear-btn:hover {
  background-color: #fee2e2;
  color: #ef4444;
}

/* ─── Word Chips (clickable single-word TTS) ────── */
.word-chips {
  margin-bottom: 16px;
}

.word-chips-label {
  font-size: 12px;
  color: #94a3b8;
  font-weight: 500;
  display: block;
  margin-bottom: 8px;
}

.word-chips-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.word-chip {
  background: #f1f5f9;
  border: 1.5px solid #e2e8f0;
  color: #334155;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s ease;
  font-family: inherit;
}

.word-chip:hover {
  background: #e0e7ff;
  border-color: #a5b4fc;
  color: #4338ca;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(99, 102, 241, 0.15);
}

.word-chip.word-speaking {
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: white;
  border-color: transparent;
  box-shadow: 0 2px 10px rgba(99, 102, 241, 0.35);
  animation: wordPulse 0.6s ease;
}

@keyframes wordPulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

/* ─── Translation ────────────────────────────────── */
.translation-section {
  min-height: 36px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

.translate-btn {
  background: white;
  color: #6b7280;
  border: 1px solid #d1d5db;
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.translate-btn:hover:not(:disabled) {
  background: #f3f4f6;
  color: #374151;
}

.translate-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.translation-result {
  color: #4b5563;
  font-size: 17px;
  font-weight: 500;
  padding: 10px 18px;
  background-color: #f8fafc;
  border-radius: 10px;
  text-align: center;
  width: 100%;
  box-sizing: border-box;
}

/* ─── Controls ───────────────────────────────────── */
.controls-group {
  display: flex;
  gap: 14px;
  margin-bottom: 24px;
  flex-wrap: wrap;
  justify-content: center;
}

.action-btn {
  color: white;
  border: none;
  padding: 13px 30px;
  font-size: 17px;
  font-weight: 600;
  border-radius: 50px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.action-btn:hover:not(:disabled) {
  transform: translateY(-2px);
}

.action-btn:active:not(:disabled) {
  transform: translateY(0);
}

.action-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.next-btn {
  background: linear-gradient(135deg, #64748b, #475569);
  box-shadow: 0 4px 12px rgba(71, 85, 105, 0.3);
}

.next-btn:hover { background: linear-gradient(135deg, #475569, #334155); }

.record-btn {
  background: linear-gradient(135deg, #10b981, #059669);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.record-btn:hover:not(:disabled) { background: linear-gradient(135deg, #059669, #047857); }

.stop-btn {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
  animation: pulse 1.5s infinite;
}

.stop-btn:hover { background: linear-gradient(135deg, #dc2626, #b91c1c); }

/* ─── Score Card ─────────────────────────────────── */
.score-card {
  background: white;
  padding: 24px 32px;
  border-radius: 20px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.07);
  margin-bottom: 24px;
  text-align: center;
  min-width: 320px;
  max-width: 620px;
  width: 100%;
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.recognized-text {
  font-size: 17px;
  color: #374151;
  margin-bottom: 18px;
  font-style: italic;
  word-break: break-word;
}

.recognized-text .label,
.diff-display .label {
  font-style: normal;
  font-size: 13px;
  color: #9ca3af;
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
}

.recognizing-msg {
  color: #6b7280;
  font-size: 14px;
  animation: blink 1.5s infinite;
}

/* ─── Diff Display ───────────────────────────────── */
.diff-display {
  margin-bottom: 20px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 12px;
}

.diff-words {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: center;
  margin-bottom: 10px;
}

.diff-word {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 500;
  transition: transform 0.15s ease;
  cursor: default;
}

.diff-word:hover {
  transform: scale(1.08);
}

.diff-correct {
  background: #dcfce7;
  color: #166534;
}

.diff-missing {
  background: #fee2e2;
  color: #991b1b;
  text-decoration: line-through;
}

.diff-extra {
  background: #fef3c7;
  color: #92400e;
  font-style: italic;
}

.diff-legend {
  display: flex;
  gap: 16px;
  justify-content: center;
  font-size: 12px;
  color: #6b7280;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.dot-correct { background: #22c55e; }
.dot-missing { background: #ef4444; }
.dot-extra { background: #f59e0b; }

/* ─── Score Circle ───────────────────────────────── */
.score-circle {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: 6px solid #e5e7eb;
  margin: 0 auto;
  transition: border-color 0.3s;
}

.score-small {
  width: 80px;
  height: 80px;
  border-width: 4px;
}

.score-small .score-number {
  font-size: 24px;
}

.score-small .score-number .percent {
  font-size: 13px;
}

.score-number {
  font-size: 36px;
  font-weight: 700;
  line-height: 1;
}

.score-number .percent {
  font-size: 18px;
}

.score-label {
  font-size: 14px;
  font-weight: 600;
  margin-top: 4px;
}

.score-excellent { border-color: #10b981; color: #10b981; }
.score-good { border-color: #f59e0b; color: #f59e0b; }
.score-needs-work { border-color: #ef4444; color: #ef4444; }

/* ─── Audio Player ───────────────────────────────── */
.audio-player {
  background: white;
  padding: 18px;
  border-radius: 14px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 24px;
  border: 1px solid rgba(0, 0, 0, 0.04);
}

.audio-label {
  margin: 0 0 10px 0;
  color: #4b5563;
  font-weight: 500;
  font-size: 14px;
}

/* ─── Previous Result (Re-record comparison) ────── */
.previous-card {
  background: #f8fafc;
  padding: 20px 28px;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  margin-bottom: 24px;
  max-width: 620px;
  width: 100%;
  border: 1px dashed #cbd5e1;
}

.previous-title {
  font-size: 15px;
  color: #64748b;
  margin: 0 0 12px;
  font-weight: 600;
}

.previous-body {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  justify-content: center;
}

.previous-text {
  font-size: 15px;
  color: #475569;
  font-style: italic;
  flex: 1;
  min-width: 180px;
}

.previous-text .label {
  font-style: normal;
  color: #94a3b8;
  font-size: 12px;
  display: block;
  margin-bottom: 2px;
}

.previous-audio {
  width: 100%;
}

.previous-audio audio {
  width: 100%;
}

/* ─── Shortcut Hint ──────────────────────────────── */
.shortcut-hint {
  margin-top: 8px;
  font-size: 12px;
  color: #94a3b8;
  text-align: center;
}

.shortcut-hint kbd {
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  padding: 1px 6px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
}

/* ─── Constructed Display (Substitution Drill) ──── */
.constructed-display {
  margin-bottom: 16px;
  padding: 16px 18px;
  background: linear-gradient(135deg, #eff6ff, #f5f3ff);
  border-radius: 14px;
  border: 1px solid #ddd6fe;
}

.pattern-badge {
  font-size: 12px;
  font-weight: 600;
  color: #6366f1;
  margin-bottom: 10px;
}

.pattern-hint {
  font-weight: 400;
  color: #a5b4fc;
}

.constructed-sentence {
  font-size: 21px;
  font-weight: 500;
  color: #1e293b;
  line-height: 1.8;
  margin: 0;
}

.seg-slot {
  display: inline;
  background: none;
  border: none;
  font: inherit;
  font-size: inherit;
  font-weight: 600;
  color: #4f46e5;
  border-bottom: 2px dashed #818cf8;
  cursor: pointer;
  padding: 0 2px;
  margin: 0;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
  line-height: inherit;
  vertical-align: baseline;
}

.seg-slot:hover {
  color: #3730a3;
  border-bottom-color: #4f46e5;
  background: rgba(99, 102, 241, 0.08);
  border-radius: 4px 4px 0 0;
}

.seg-slot:active {
  transform: scale(0.97);
}

.readonly-pattern {
  background-color: #f8fafc !important;
  color: #94a3b8 !important;
  font-size: 15px !important;
  min-height: 60px !important;
  cursor: default;
}

/* ─── Animations ─────────────────────────────────── */
@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.6); }
  70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.fade-in {
  animation: fadeIn 0.4s ease forwards;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
