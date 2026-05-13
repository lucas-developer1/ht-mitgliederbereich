<!-- ====================================================== -->
<!-- BLOCK 1: DRIP CONTENT - Lektionsseite (Video & Todos)  -->
<!-- ====================================================== -->
<script>
(function() {
  'use strict';
  window.__lessonLocked = null;
  
  // Promise das resolved wenn der Check fertig ist
  window.__lessonLockChecked = new Promise((resolve) => {
    window.__resolveLessonLockCheck = resolve;
  });
  
  function initDripContentLesson() {
    // Warte auf DripContent Global Core (mit Timeout-Schutz)
    const maxWait = 3000;
    const startTime = Date.now();
    
    function tryInit() {
      if (Date.now() - startTime > maxWait) {
        console.warn('DripContent: Global core not loaded after 3s, treating as available');
        window.__lessonLocked = false;
        document.body.classList.add('lesson-available');
        window.__resolveLessonLockCheck(false);
        return;
      }
      
      if (!window.DripContent) {
        setTimeout(tryInit, 50);
        return;
      }
      
      performCheck();
    }
    
    function performCheck() {
      const lessonEl = document.querySelector('[data-lesson-id][data-available-from]');
      
      if (!lessonEl) {
        window.__lessonLocked = false;
        document.body.classList.add('lesson-available');
        window.__resolveLessonLockCheck(false);
        return;
      }
      
      const availableFromAttr = lessonEl.getAttribute('data-available-from');
      
      if (!availableFromAttr || availableFromAttr.trim() === '') {
        window.__lessonLocked = false;
        document.body.classList.add('lesson-available');
        window.__resolveLessonLockCheck(false);
        return;
      }
      
      const { isAvailable, availableFrom, formatted } = 
        window.DripContent.checkAvailability(lessonEl);
      
      if (isAvailable) {
        window.__lessonLocked = false;
        document.body.classList.add('lesson-available');
        window.__resolveLessonLockCheck(false);
        return;
      }
      
      // ========== LEKTION IST GESPERRT ==========
      window.__lessonLocked = true;
      document.body.classList.add('lesson-locked', 'drip-locked');
      document.body.classList.remove('lesson-available');
      window.__resolveLessonLockCheck(true);
      
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          lockVideo(availableFrom, formatted);
          lockTodos();
        });
      } else {
        lockVideo(availableFrom, formatted);
        lockTodos();
      }
    }
    
    // 1. VIDEO SPERREN
    function lockVideo(availableFrom, formatted) {
      const wrapper = document.querySelector('.wrapper-video-embed');
      if (!wrapper) {
        console.warn('Drip Content: wrapper-video-embed not found');
        return;
      }
      
      if (wrapper.querySelector('.drip-video-overlay')) return;
      
      wrapper.style.position = 'relative';
      
      const videoOverlay = document.createElement('div');
      videoOverlay.className = 'drip-video-overlay';
      videoOverlay.id = 'drip-video-overlay';
      videoOverlay.innerHTML = `
        <div class="drip-video-lock-content">
          <div class="drip-video-lock-icon">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="11" width="16" height="11" rx="2" fill="white" fill-opacity="0.9"/>
              <path d="M7 11V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V11" stroke="white" stroke-opacity="0.9" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </div>
          <h3 class="drip-video-lock-title">Diese Lektion ist noch nicht verfügbar</h3>
          <p class="drip-video-lock-subtitle">
            <span data-drip-video-countdown></span>
          </p>
        </div>
      `;
      
      wrapper.appendChild(videoOverlay);
      
      const iframe = wrapper.querySelector('iframe');
      if (iframe) {
        iframe.style.pointerEvents = 'none';
        iframe.setAttribute('tabindex', '-1');
      }
      
      const countdownEl = videoOverlay.querySelector('[data-drip-video-countdown]');
      
      window.DripContent.startCountdown(
        availableFrom,
        (formattedTime, remaining) => {
          if (remaining > 24 * 60 * 60 * 1000) {
            countdownEl.innerHTML = `Verfügbar ab ${formatted}`;
          } else {
            countdownEl.innerHTML = `Verfügbar in <strong>${formattedTime}</strong>`;
          }
        },
        () => location.reload()
      );
    }
    
    // 2. TODOS VERSTECKEN
    function lockTodos() {
      document.querySelectorAll('[data-role="todo"]').forEach(todo => {
        todo.style.display = 'none';
        todo.setAttribute('aria-hidden', 'true');
      });
      
      document.querySelectorAll('.todo-wrapper, .todos-container, [data-todos-wrapper]').forEach(container => {
        container.style.display = 'none';
      });
    }
    
    tryInit();
  }

  initDripContentLesson();
})();
</script>

<style>
/* DRIP CONTENT - Overlay auf wrapper-video-embed */

.wrapper-video-embed {
  position: relative !important;
}

.drip-video-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.95);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 97;
  border-radius: 20px;
}

.drip-video-lock-content {
  text-align: center;
  color: white;
  padding: 48px 32px;
  max-width: 380px;
}

.drip-video-lock-icon {
  margin-bottom: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.9;
}

.drip-video-lock-icon svg {
  width: 52px;
  height: 52px;
}

.drip-video-lock-title {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 6px 0;
  color: #ffffff;
  letter-spacing: -0.3px;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif;
}

.drip-video-lock-subtitle {
  font-size: 14px;
  color: rgba(255,255,255,0.5);
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif;
}

.drip-video-lock-subtitle strong {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif;
  font-size: 44px;
  font-weight: 500;
  color: #ffffff;
  display: block;
  margin-top: 20px;
  letter-spacing: 2px;
  font-variant-numeric: tabular-nums;
}

/* ========== MOBILE OPTIMIERUNG ========== */
@media screen and (max-width: 767px) {
  .drip-video-overlay {
    border-radius: 0;
  }
  
  .drip-video-lock-content {
    padding: 24px 16px;
    max-width: 100%;
  }
  
  .drip-video-lock-icon {
    margin-bottom: 16px;
  }
  
  .drip-video-lock-icon svg {
    width: 36px;
    height: 36px;
  }
  
  .drip-video-lock-title {
    font-size: 16px;
    margin: 0 0 4px 0;
  }
  
  .drip-video-lock-subtitle {
    font-size: 12px;
  }
  
  .drip-video-lock-subtitle strong {
    font-size: 28px;
    margin-top: 12px;
    letter-spacing: 1px;
  }
}

/* Extra kleine Screens (iPhone SE etc.) */
@media screen and (max-width: 375px) {
  .drip-video-lock-content {
    padding: 16px 12px;
  }
  
  .drip-video-lock-icon svg {
    width: 28px;
    height: 28px;
  }
  
  .drip-video-lock-title {
    font-size: 14px;
  }
  
  .drip-video-lock-subtitle strong {
    font-size: 24px;
    margin-top: 8px;
  }
}

body.lesson-locked [data-role="todo"],
body.drip-locked [data-role="todo"] {
  display: none !important;
}
</style>


<!-- ====================================================== -->
<!-- BLOCK 2: NAVIGATION BUTTONS (Zurück/Weiter)            -->
<!-- ====================================================== -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  const courseEl = document.querySelector('[data-course-id]') || document.querySelector('[data-lesson]');
  const courseSlug = courseEl?.getAttribute('data-course-id');
  
  if (!courseSlug) return;
  
  const courseUrl = `/kurse/${courseSlug}`;
  const allCoursesUrl = 'https://app.hundetraining.de/ubersicht/alle-kurse';
  
  // ZURÜCK-Button
  const prevButton = document.querySelector('[data-nav="prev"], [data-prev-lesson]');
  if (prevButton && (!prevButton.href || prevButton.href.endsWith('#'))) {
    prevButton.href = courseUrl;
  }
  
  // WEITER-Button - Text-basierte Suche
  document.querySelectorAll('a').forEach(link => {
    const text = link.textContent.toLowerCase();
    if (text.includes('weiter') || text.includes('nächste') || text.includes('next')) {
      const href = link.getAttribute('href');
      if (!href || href.trim() === '' || href === '#') {
        link.setAttribute('href', allCoursesUrl);
      }
    }
  });
});
</script>


<!-- ====================================================== -->
<!-- BLOCK 3: RESOURCE DOWNLOAD (Mac-Fix)                   -->
<!-- ====================================================== -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('[data-resource-download]').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      const downloadUrl = this.getAttribute('href');
      
      if (downloadUrl) {
        downloadFileForMac(downloadUrl);
        showDownloadToast();
      }
      
      return false;
    }, true);
  });
  async function downloadFileForMac(url) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Fetch failed');
      
      const blob = await response.blob();
      const filename = decodeURIComponent(url.split('/').pop().split('?')[0]);
      
      const downloadBlob = new Blob([blob], { 
        type: 'application/octet-stream'
      });
      
      const blobUrl = URL.createObjectURL(downloadBlob);
      
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.style.display = 'none';
      
      document.body.appendChild(a);
      
      const clickEvent = new MouseEvent('click', {
        view: window,
        bubbles: true,
        cancelable: true,
        isTrusted: true
      });
      
      a.dispatchEvent(clickEvent);
      
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      }, 100);
      
    } catch (error) {
      macFallbackDownload(url);
    }
  }
  
  function macFallbackDownload(url) {
    const filename = decodeURIComponent(url.split('/').pop().split('?')[0]);
    const downloadUrl = url + (url.includes('?') ? '&' : '?') + 'dl=1&force=true';
    
    const newWindow = window.open('', '_blank');
    newWindow.document.write(``);
  }
  
  function showDownloadToast() {
    const toast = document.createElement('div');
    toast.innerHTML = '📥 Download gestartet';
    toast.style.cssText = `
      position: fixed; top: 20px; right: 20px;
      background: #4CAF50; color: white;
      padding: 12px 20px; border-radius: 6px;
      z-index: 9999; font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }
});
</script>


<!-- ====================================================== -->
<!-- BLOCK 4: MODUL CONDITIONAL VISIBILITY                  -->
<!-- ====================================================== -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  const lessonEl = document.querySelector('[data-lesson]') || document.querySelector('[data-lesson-id]');
  if (!lessonEl) return;
  
  // Hole Modul-Info aus CMS
  const moduleSlug = lessonEl.getAttribute('data-module-id') || 
                     lessonEl.getAttribute('data-lesson-module') ||
                     null;
  
  const isPartOfModule = !!moduleSlug;
  
  // CSS-Klassen für Conditional Styling
  document.body.classList.toggle('has-module', isPartOfModule);
  document.body.classList.toggle('no-module', !isPartOfModule);
  
  // Data-Attribute für weitere Scripts
  document.body.setAttribute('data-has-module', isPartOfModule ? 'true' : 'false');
  if (moduleSlug) {
    document.body.setAttribute('data-current-module', moduleSlug);
  }
  
  // Conditional Visibility für Elemente
  applyConditionalVisibility(isPartOfModule, moduleSlug);
});

function applyConditionalVisibility(hasModule, moduleSlug) {
  // Verstecke Elemente die NUR ohne Module gezeigt werden sollen
  document.querySelectorAll('[data-hide-if-module]').forEach(el => {
    el.style.display = hasModule ? 'none' : '';
  });
  
  // Zeige Elemente die NUR mit Modulen gezeigt werden sollen
  document.querySelectorAll('[data-show-if-module]').forEach(el => {
    el.style.display = hasModule ? '' : 'none';
  });
  
  // Verstecke Elemente für spezifische Module
  document.querySelectorAll('[data-hide-for-modules]').forEach(el => {
    const hideForModules = el.getAttribute('data-hide-for-modules').split(',').map(s => s.trim());
    const shouldHide = moduleSlug && hideForModules.includes(moduleSlug);
    el.style.display = shouldHide ? 'none' : '';
  });
  
  // Zeige Elemente nur für spezifische Module
  document.querySelectorAll('[data-show-for-modules]').forEach(el => {
    const showForModules = el.getAttribute('data-show-for-modules').split(',').map(s => s.trim());
    const shouldShow = moduleSlug && showForModules.includes(moduleSlug);
    el.style.display = shouldShow ? '' : 'none';
  });
}
</script>


<!-- ====================================================== -->
<!-- BLOCK 5: RESOURCE LIST VISIBILITY                      -->
<!-- ====================================================== -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  const textElement = document.getElementById('hide-title-empty');
  const collectionList = document.querySelector('.f_m-wrapper-resource-list');
  
  if (!textElement || !collectionList) return;
  
  // Setze initial auf hidden
  textElement.style.display = 'none';
  
  function checkVisibleItems() {
    const items = collectionList.querySelectorAll('.w-dyn-item');
    
    let visibleCount = 0;
    items.forEach(item => {
      const style = window.getComputedStyle(item);
      if (style.display !== 'none' && 
          style.visibility !== 'hidden' && 
          item.offsetParent !== null) {
        visibleCount++;
      }
    });
    
    // UMGEDREHT: Zeige Text NUR wenn Items da sind
    textElement.style.display = visibleCount > 0 ? '' : 'none';
  }
  
  setTimeout(checkVisibleItems, 500);
  
  const observer = new MutationObserver(() => {
    clearTimeout(window.filterCheckTimeout);
    window.filterCheckTimeout = setTimeout(checkVisibleItems, 150);
  });
  
  observer.observe(collectionList, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class']
  });
});
</script>


<!-- ============================================================ -->
<!-- BLOCK 6: UNIVERSAL VIDEO PLAYER + PROGRESS TRACKING  🆕 NEU  -->
<!-- ============================================================ -->
<!--                                                                
  Unterstützt aktuell:
    - Vimeo Embed (iframe src enthält player.vimeo.com)
    - Bunny Embed (iframe src enthält mediadelivery.net)
  
  Vorbereitet für ZUKUNFT (auskommentiert, siehe Section "FUTURE"):
    - Bunny ID-Only Modus (data-bunny-video="VIDEO_ID")
    - Vimeo ID-Only Modus (data-vimeo-video="VIDEO_ID")
                                                                  
  Business-Logik IDENTISCH zur Vorgängerversion:
    - "Nie rückwärts" Progress (sec/dur/percent)
    - Auto-Resume bei prev.sec > 10
    - Auto-Complete Todo bei 95%
    - Manual Override Respekt
    - localStorage Struktur unverändert
    - Backend-Sync via window.learningAPI
-->
<script>
(function() {
  'use strict';
  
  // ========================================================
  // UNIVERSAL VIDEO PLAYER MODUL (window.VideoPlayer)
  // ========================================================
  // Wird global verfügbar gemacht, damit Block 7 (Auto-Play
  // Overlay) dieselbe Player-Instanz nutzen kann statt eine
  // zweite zu erstellen (würde sonst Events doppelt feuern).
  
  window.VideoPlayer = window.VideoPlayer || (function() {
    
    // ----- KONFIGURATION -----
    const VIMEO_SDK_URL = 'https://player.vimeo.com/api/player.js';
    const BUNNY_SDK_URL = 'https://assets.mediadelivery.net/playerjs/playerjs-latest.min.js';
    
    // FUTURE: Bunny Library-ID für ID-Only-Modus
    // Wird erst genutzt, wenn data-bunny-video Attribute eingesetzt werden
    const BUNNY_DEFAULT_LIBRARY_ID = '658884';
    
    // ----- INTERNAL STATE -----
    let _vimeoSDKPromise = null;
    let _bunnySDKPromise = null;
    let _sharedPlayerPromise = null; // Cache für Player-Instanz (Block 6 + 7 teilen sich diese)
    
    // ----- LOGGER -----
    function log(...args) {
      try { console.log('[Video Player]', ...args); } catch {}
    }
    function warn(...args) {
      try { console.warn('[Video Player]', ...args); } catch {}
    }
    
    // ========================================================
    // IFRAME-AUFLÖSUNG
    // ========================================================
    // Findet das iframe-Element in der Lektionsseite.
    // Strategie:
    //   1. Wrapper [data-video="lesson"] → iframe drin (HAUPTFALL aktuell)
    //   2. .wrapper-video-embed iframe (Fallback)
    //   3. iframe direkt mit Vimeo/Bunny-URL (letzter Fallback)
    //   
    // FUTURE: Wenn data-bunny-video / data-vimeo-video gefunden wird,
    //         baut die Funktion den iframe selbst (siehe buildBunnyIframe / buildVimeoIframe)
    function resolveIframe() {
      const wrapper = document.querySelector('[data-video="lesson"]');
      
      // ===== FUTURE: ID-Only-Modus =====
      // Wenn am Wrapper ein data-bunny-video oder data-vimeo-video gefunden wird,
      // wird der iframe automatisch generiert. Aktuell auskommentiert, da
      // wir noch fertige Embeds nutzen.
      //
      // if (wrapper) {
      //   const bunnyId = wrapper.getAttribute('data-bunny-video');
      //   if (bunnyId) {
      //     const libId = wrapper.getAttribute('data-bunny-library') || BUNNY_DEFAULT_LIBRARY_ID;
      //     return buildBunnyIframe(wrapper, libId, bunnyId);
      //   }
      //   const vimeoId = wrapper.getAttribute('data-vimeo-video');
      //   if (vimeoId) {
      //     const hash = wrapper.getAttribute('data-vimeo-hash') || '';
      //     return buildVimeoIframe(wrapper, vimeoId, hash);
      //   }
      // }
      
      // 1. Standard-Fall: Wrapper mit iframe drin
      if (wrapper) {
        const iframe = wrapper.querySelector('iframe');
        if (iframe) return iframe;
      }
      
      // 2. Fallback: Wrapper-Klasse
      const wrappedIframe = document.querySelector('.wrapper-video-embed iframe');
      if (wrappedIframe) return wrappedIframe;
      
      // 3. Letzter Fallback: iframe per URL erkennen
      const directIframe = 
        document.querySelector('iframe[src*="vimeo.com"]') ||
        document.querySelector('iframe[src*="mediadelivery.net"]');
      
      return directIframe || null;
    }
    
    // ========================================================
    // FUTURE: IFRAME-BUILDER (aktuell nicht im Einsatz)
    // ========================================================
    /*
    function buildBunnyIframe(container, libraryId, videoId) {
      // Cleanup vorheriges
      const oldIframe = container.querySelector('iframe');
      if (oldIframe) oldIframe.remove();
      
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'position:relative;padding-top:56.25%;';
      
      const iframe = document.createElement('iframe');
      iframe.src = `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?autoplay=false&loop=false&muted=false&preload=true&responsive=true`;
      iframe.loading = 'lazy';
      iframe.style.cssText = 'border:0;position:absolute;top:0;height:100%;width:100%;';
      iframe.setAttribute('allow', 'accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;');
      iframe.setAttribute('allowfullscreen', 'true');
      
      wrapper.appendChild(iframe);
      container.appendChild(wrapper);
      return iframe;
    }
    
    function buildVimeoIframe(container, videoId, hash) {
      const oldIframe = container.querySelector('iframe');
      if (oldIframe) oldIframe.remove();
      
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'padding:56.25% 0 0 0;position:relative;';
      
      const iframe = document.createElement('iframe');
      const hashParam = hash ? `&h=${hash}` : '';
      iframe.src = `https://player.vimeo.com/video/${videoId}?${hashParam}&autopause=1&loop=0`;
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      iframe.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;';
      
      wrapper.appendChild(iframe);
      container.appendChild(wrapper);
      return iframe;
    }
    */
    
    // ========================================================
    // PROVIDER-DETECTION
    // ========================================================
    function detect(iframe) {
      if (!iframe) return null;
      const src = iframe.src || iframe.getAttribute('src') || '';
      if (src.includes('player.vimeo.com')) return 'vimeo';
      if (src.includes('mediadelivery.net')) return 'bunny';
      return null;
    }
    
    // ========================================================
    // SDK-LOADER (gecacht – jedes SDK wird nur 1x geladen)
    // ========================================================
    function loadVimeoSDK() {
      if (_vimeoSDKPromise) return _vimeoSDKPromise;
      
      _vimeoSDKPromise = new Promise((resolve, reject) => {
        if (window.Vimeo?.Player) {
          resolve(window.Vimeo);
          return;
        }
        const s = document.createElement('script');
        s.src = VIMEO_SDK_URL;
        s.onload = () => {
          if (window.Vimeo?.Player) resolve(window.Vimeo);
          else reject(new Error('Vimeo SDK loaded but Player not available'));
        };
        s.onerror = () => reject(new Error('Vimeo SDK failed to load'));
        document.head.appendChild(s);
      });
      
      return _vimeoSDKPromise;
    }
    
    function loadBunnySDK() {
      if (_bunnySDKPromise) return _bunnySDKPromise;
      
      _bunnySDKPromise = new Promise((resolve, reject) => {
        if (window.playerjs?.Player) {
          resolve(window.playerjs);
          return;
        }
        const s = document.createElement('script');
        s.src = BUNNY_SDK_URL;
        s.onload = () => {
          if (window.playerjs?.Player) resolve(window.playerjs);
          else reject(new Error('Bunny SDK loaded but playerjs not available'));
        };
        s.onerror = () => reject(new Error('Bunny SDK failed to load'));
        document.head.appendChild(s);
      });
      
      return _bunnySDKPromise;
    }
    
    function loadSDK(provider) {
      if (provider === 'vimeo') return loadVimeoSDK();
      if (provider === 'bunny') return loadBunnySDK();
      return Promise.reject(new Error('Unknown provider: ' + provider));
    }
    
    // ========================================================
    // URL-PARAMETER ABSICHERN
    // ========================================================
    // Stellt sicher dass autopause/loop korrekt gesetzt sind.
    // (Verhindert Endlosschleifen und gleichzeitiges Abspielen.)
    function secureIframeUrl(iframe, provider) {
      try {
        const u = new URL(iframe.src, location.origin);
        
        if (provider === 'vimeo') {
          if (!u.searchParams.has('autopause')) u.searchParams.set('autopause', '1');
          u.searchParams.set('loop', '0');
        } else if (provider === 'bunny') {
          // Bunny nutzt loop=false/true und autoplay=false/true
          u.searchParams.set('loop', 'false');
          // autoplay wird absichtlich NICHT angefasst – kann pro Embed unterschiedlich sein
        }
        
        const newUrl = u.toString();
        if (iframe.src !== newUrl) {
          iframe.src = newUrl;
        }
      } catch (e) {
        warn('Could not secure iframe URL:', e);
      }
    }
    
    // ========================================================
    // ADAPTER: Einheitliche Player-API
    // ========================================================
    // Stellt für Vimeo UND Bunny dieselbe Schnittstelle bereit.
    // 
    // API:
    //   adapter.provider           → 'vimeo' | 'bunny'
    //   adapter.native             → das underlying Vimeo.Player / playerjs.Player
    //   adapter.ready()            → Promise<void>
    //   adapter.getCurrentTime()   → Promise<number>
    //   adapter.getDuration()      → Promise<number>
    //   adapter.setCurrentTime(t)  → Promise<void>
    //   adapter.pause()            → Promise<void>
    //   adapter.on(event, cb)      → fügt Event-Listener hinzu
    //
    // Events:
    //   'ready'      → ()
    //   'timeupdate' → ({seconds, duration})
    //   'pause'      → ()
    //   'play'       → ()
    //   'ended'      → ()
    //   'seeked'     → ({seconds})
    function createAdapter(provider, nativePlayer) {
      const adapter = {
        provider,
        native: nativePlayer,
        _readyPromise: null,
        _listeners: { ready: [], timeupdate: [], pause: [], play: [], ended: [], seeked: [] }
      };
      
      // -------- VIMEO --------
      if (provider === 'vimeo') {
        adapter._readyPromise = nativePlayer.ready();
        
        adapter.ready = () => adapter._readyPromise;
        adapter.getCurrentTime = () => nativePlayer.getCurrentTime();
        adapter.getDuration = () => nativePlayer.getDuration();
        adapter.setCurrentTime = (t) => nativePlayer.setCurrentTime(t);
        adapter.pause = () => nativePlayer.pause();
        
        adapter.on = (event, cb) => {
          adapter._listeners[event]?.push(cb);
          if (event === 'timeupdate') {
            nativePlayer.on('timeupdate', (d) => cb({ seconds: d.seconds, duration: d.duration }));
          } else if (event === 'seeked') {
            nativePlayer.on('seeked', (d) => cb({ seconds: d.seconds }));
          } else if (event === 'ready') {
            adapter._readyPromise.then(() => cb()).catch(() => {});
          } else {
            nativePlayer.on(event, () => cb());
          }
        };
        
        // setLoop falls verfügbar
        try { nativePlayer.setLoop(false); } catch {}
        
        return adapter;
      }
      
      // -------- BUNNY --------
      if (provider === 'bunny') {
        // Bunny Player.js nutzt Callbacks → wrappen in Promises
        function callbackToPromise(method) {
          return new Promise((resolve, reject) => {
            try {
              nativePlayer[method]((value) => resolve(value));
              // Sicherheit: Timeout falls Callback nie kommt
              setTimeout(() => resolve(0), 3000);
            } catch (e) {
              reject(e);
            }
          });
        }
        
        // Ready-Promise: löst auf wenn 'ready'-Event feuert
        adapter._readyPromise = new Promise((resolve) => {
          let resolved = false;
          
          nativePlayer.on('ready', () => {
            if (!resolved) {
              resolved = true;
              resolve();
            }
          });
          
          // Safety-Timeout (Bunny ready kann manchmal vor Listener kommen)
          setTimeout(() => {
            if (!resolved) {
              resolved = true;
              log('Bunny ready timeout (5s) - continuing anyway');
              resolve();
            }
          }, 5000);
        });
        
        adapter.ready = () => adapter._readyPromise;
        adapter.getCurrentTime = () => callbackToPromise('getCurrentTime');
        adapter.getDuration = () => callbackToPromise('getDuration');
        
        adapter.setCurrentTime = (t) => {
          return new Promise((resolve) => {
            try {
              nativePlayer.setCurrentTime(t);
            } catch (e) {
              warn('setCurrentTime failed:', e);
            }
            setTimeout(resolve, 50);
          });
        };
        
        adapter.pause = () => {
          return new Promise((resolve) => {
            try {
              nativePlayer.pause();
            } catch (e) {
              warn('pause failed:', e);
            }
            setTimeout(resolve, 50);
          });
        };
        
        adapter.on = (event, cb) => {
          adapter._listeners[event]?.push(cb);
          
          if (event === 'ready') {
            adapter._readyPromise.then(() => cb()).catch(() => {});
            return;
          }
          
          if (event === 'timeupdate') {
            nativePlayer.on('timeupdate', (data) => {
              // Bunny timeupdate-payload: { seconds, duration }
              cb({
                seconds: data?.seconds || 0,
                duration: data?.duration || 0
              });
            });
            return;
          }
          
          if (event === 'seeked') {
            nativePlayer.on('seeked', (data) => {
              cb({ seconds: data?.seconds || 0 });
            });
            return;
          }
          
          // Standard-Events: play, pause, ended
          nativePlayer.on(event, () => cb());
        };
        
        return adapter;
      }
      
      throw new Error('Unknown provider for adapter: ' + provider);
    }
    
    // ========================================================
    // SHARED PLAYER (Block 6 + 7 teilen sich eine Instanz)
    // ========================================================
    // Wird beim ersten Aufruf erstellt und gecached, sodass
    // Block 7 (Auto-Play Overlay) nicht eine zweite Player-Instanz
    // auf demselben iframe erzeugt (was Doppel-Events verursachen würde).
    function getSharedPlayer() {
      if (_sharedPlayerPromise) return _sharedPlayerPromise;
      
      _sharedPlayerPromise = (async function() {
        const iframe = resolveIframe();
        if (!iframe) {
          throw new Error('No iframe found on lesson page');
        }
        
        const provider = detect(iframe);
        if (!provider) {
          throw new Error('Could not detect video provider from iframe src: ' + iframe.src);
        }
        
        log('Provider detected:', provider);
        
        // URL absichern (autopause/loop)
        secureIframeUrl(iframe, provider);
        
        // Manche iframes brauchen ein 'id', damit Player.js sie eindeutig zuordnet
        if (!iframe.id) {
          iframe.id = 'lesson-video-iframe-' + Date.now();
        }
        
        // SDK laden
        await loadSDK(provider);
        log('SDK loaded for', provider);
        
        // Native Player erstellen
        let nativePlayer;
        if (provider === 'vimeo') {
          nativePlayer = new window.Vimeo.Player(iframe);
        } else if (provider === 'bunny') {
          nativePlayer = new window.playerjs.Player(iframe);
        }
        
        // Adapter erstellen
        const adapter = createAdapter(provider, nativePlayer);
        
        // Warte bis Player ready
        await adapter.ready();
        log('Player ready');
        
        return adapter;
      })().catch(err => {
        warn('Failed to initialize player:', err);
        _sharedPlayerPromise = null; // erlaube Retry
        throw err;
      });
      
      return _sharedPlayerPromise;
    }
    
    // Public API
    return {
      detect,
      loadSDK,
      createAdapter,
      resolveIframe,
      getSharedPlayer,
      _log: log,
      _warn: warn
    };
  })();
  
  
  // ========================================================
  // BUSINESS LOGIC: PROGRESS TRACKING (wie bisher, nur Player-agnostisch)
  // ========================================================
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      // DRIP CONTENT CHECK: Warte auf den Lock-Check
      if (window.__lessonLocked === null && window.__lessonLockChecked) {
        await window.__lessonLockChecked;
      }
      
      if (window.__lessonLocked === true) {
        console.log('[Video Player] Lektion ist gesperrt, Player wird nicht initialisiert');
        return;
      }
      
      const root = document.querySelector('[data-lesson]');
      if (!root) return;
      
      // iframe finden (vorab, damit wir prüfen können ob überhaupt ein Video da ist)
      const iframe = window.VideoPlayer.resolveIframe();
      if (!iframe) {
        window.VideoPlayer._warn('No video iframe found on this lesson page');
        return;
      }
      
      const courseSlug = root.getAttribute('data-course-id');
      const lessonSlug = root.getAttribute('data-lesson-id');
      const title      = root.getAttribute('data-lesson-title') || '';
      const headline   = root.getAttribute('data-lesson-headline') || '';
      const index      = root.getAttribute('data-lesson-index') || '';
      const KEY        = 'progressByLesson';
      
      const loadMap = () => { try { return JSON.parse(localStorage.getItem(KEY)||'{}') } catch { return {} } };
      const saveMap = (m) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {} };
      const prev    = loadMap()[lessonSlug] || {};
      
      // Nie rückwärts: merke bisherige Max-Werte
      let maxPercent = Math.max(0, Math.min(100, Math.round(prev.percent || 0)));
      let maxSec     = Math.max(0, Math.floor(prev.sec || 0));
      let maxDur     = Math.max(0, Math.floor(prev.dur || 0));
      
      function clampNonDecreasing(sec, dur, p) {
        const newDur = Math.max(maxDur, Math.floor(dur || 0));
        const newSec = Math.min(Math.max(maxSec, Math.floor(sec || 0)), newDur || 0);
        const newPct = Math.max(maxPercent, Math.round(p || 0));
        maxDur = newDur;
        maxSec = newSec;
        maxPercent = Math.min(100, newPct);
        return { sec: newSec, dur: newDur, percent: maxPercent };
      }
      
      function saveLocal(sec, dur, p) {
        const map = loadMap();
        const c = clampNonDecreasing(sec, dur, p);
        map[lessonSlug] = {
          sec: c.sec,
          dur: c.dur,
          percent: c.percent,
          ts: Date.now(),
          url: location.pathname,
          title,
          courseSlug
        };
        saveMap(map);
      }
      
      async function saveProgress(sec, dur) {
        const p = dur > 0 ? Math.min(100, Math.max(0, (sec / dur) * 100)) : 0;
        saveLocal(sec, dur, p);
        
        if (window.learningAPI?.saveLessonProgress) {
          try {
            const c = clampNonDecreasing(sec, dur, p);
            await window.learningAPI.saveLessonProgress(lessonSlug, {
              sec: c.sec, dur: c.dur, percent: c.percent,
              courseSlug, url: location.pathname, title, headline, index
            });
          } catch { /* offline/Backend down -> local bleibt */ }
        }
      }
      
      // Auto-Complete Todo bei 95% (mit User-Override Respekt)
      async function autoCompleteTodo() {
        const autoTodo = document.querySelector('[data-role="todo"][data-auto-complete="video"]');
        if (!autoTodo) return;
        
        const todoId = autoTodo.getAttribute('data-todo-id');
        if (!todoId) return;
        
        // Prüfe ob User es manuell geändert hat
        const courseId = courseSlug || 'unknown-course';
        const keyForCourse = `todos:course:${courseId}`;
        const manualOverrideKey = `${keyForCourse}:manual-override`;
        
        let manualOverrides = {};
        try {
          manualOverrides = JSON.parse(localStorage.getItem(manualOverrideKey) || '{}');
        } catch {}
        
        if (manualOverrides[lessonSlug]?.[todoId]) {
          return; // User hat manuell geändert
        }
        
        if (autoTodo.classList.contains('done')) return;
        
        autoTodo.classList.add('done');
        autoTodo.setAttribute('aria-checked', 'true');
        
        let courseState = {};
        try {
          courseState = JSON.parse(localStorage.getItem(keyForCourse) || '{}');
        } catch {}
        
        if (!courseState[lessonSlug]) courseState[lessonSlug] = {};
        courseState[lessonSlug][todoId] = true;
        
        try {
          localStorage.setItem(keyForCourse, JSON.stringify(courseState));
        } catch {}
        
        if (window.learningAPI?.saveCourseTodos) {
          try {
            await window.learningAPI.saveCourseTodos(courseId, courseState);
          } catch {}
        } else if (window.learningAPI?.saveTodos) {
          try {
            await window.learningAPI.saveTodos(lessonSlug, courseState[lessonSlug]);
          } catch {}
        }
      }
      
      // ========================================================
      // PLAYER INITIALISIEREN
      // ========================================================
      let player;
      try {
        player = await window.VideoPlayer.getSharedPlayer();
      } catch (err) {
        console.warn('[Video Player] Init failed, continuing without progress tracking:', err);
        return; // Seite läuft weiter, nur kein Tracking
      }
      
      let dur = 0;
      let lastSave = 0;
      let endedOnce = false;
      let autoCompleteTriggered = false;
      
      const throttle = (sec, d) => {
        const now = performance.now();
        if (endedOnce) return;
        if (now - lastSave < 5000) return;
        lastSave = now;
        saveProgress(sec || 0, d || dur || 0);
        
        // Auto-Complete bei 95%
        const currentPercent = d > 0 ? (sec / d) * 100 : 0;
        if (currentPercent >= 95 && !autoCompleteTriggered) {
          autoCompleteTriggered = true;
          autoCompleteTodo();
        }
      };
      
      // Duration & Auto-Resume
      try {
        dur = (await player.getDuration()) || 0;
      } catch {}
      
      if ((prev.percent || 0) >= 95) {
        endedOnce = true;
        autoCompleteTriggered = true;
        
        try { await player.pause(); } catch {}
        try {
          const d = dur || (await player.getDuration()) || 0;
          if (d) await saveProgress(d, d);
        } catch {}
        
        await autoCompleteTodo();
      } else if (prev?.sec > 10) {
        const t = Math.min(prev.sec, (prev.dur || prev.sec) - 2);
        try { await player.setCurrentTime(Math.max(0, t)); } catch {}
      }
      
      // Event-Listener
      player.on('timeupdate', d => throttle(d.seconds, d.duration));
      
      player.on('pause', async () => {
        try {
          const [s, d] = await Promise.all([
            player.getCurrentTime(),
            player.getDuration()
          ]);
          saveProgress(s, d);
          
          const currentPercent = d > 0 ? (s / d) * 100 : 0;
          if (currentPercent >= 95 && !autoCompleteTriggered) {
            autoCompleteTriggered = true;
            await autoCompleteTodo();
          }
        } catch {}
      });
      
      player.on('ended', async () => {
        endedOnce = true;
        try {
          const d = (await player.getDuration()) || dur;
          await saveProgress(d, d);
          await player.pause();
          
          if (!autoCompleteTriggered) {
            autoCompleteTriggered = true;
            await autoCompleteTodo();
          }
        } catch {}
      });
      
      window.addEventListener('beforeunload', async () => {
        try {
          const [s, d] = await Promise.all([
            player.getCurrentTime(),
            player.getDuration()
          ]);
          saveProgress(s, d);
        } catch {}
      });
      
    } catch (err) {
      console.warn('[Video Player] Critical error in progress tracking:', err);
    }
  });
})();
</script>


<!-- ============================================================ -->
<!-- BLOCK 7: UNIVERSAL AUTO-PLAY OVERLAY  🆕 NEU               -->
<!-- ============================================================ -->
<script>
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // DRIP CONTENT CHECK
    if (window.__lessonLocked === null && window.__lessonLockChecked) {
      await window.__lessonLockChecked;
    }
    if (window.__lessonLocked === true) return;
    
    const overlayContainer = document.querySelector('[data-video-overlay="container"]');
    const countdownElement = document.querySelector('[data-video-overlay="countdown"]');
    const cancelButton = document.querySelector('[data-video-overlay="cancel"]');
    const nextLessonSlug = document.querySelector('[data-next-lesson]')?.getAttribute('data-next-lesson');
    
    if (!overlayContainer || !countdownElement || !nextLessonSlug) {
      return;
    }
    
    let countdownTimer = null;
    let secondsRemaining = 10;
    let overlayShown = false;
    let videoEnded = false;
    
    function getNextLessonUrl() {
      const currentPath = window.location.pathname;
      const pathParts = currentPath.split('/').filter(Boolean);
      pathParts[pathParts.length - 1] = nextLessonSlug;
      return '/' + pathParts.join('/');
    }
    
    function showOverlay() {
      overlayShown = true;
      overlayContainer.classList.add('active');
      overlayContainer.style.display = 'flex';
      secondsRemaining = 10;
      updateCountdown();
      startCountdown();
    }
    
    function hideOverlay() {
      overlayShown = false;
      overlayContainer.classList.remove('active');
      overlayContainer.style.display = 'none';
      stopCountdown();
    }
    
    function updateCountdown() {
      if (countdownElement) {
        countdownElement.textContent = secondsRemaining;
      }
    }
    
    function startCountdown() {
      stopCountdown();
      countdownTimer = setInterval(() => {
        secondsRemaining--;
        updateCountdown();
        if (secondsRemaining <= 0) {
          stopCountdown();
          redirectToNextLesson();
        }
      }, 1000);
    }
    
    function stopCountdown() {
      if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
    }
    
    function redirectToNextLesson() {
      const nextUrl = getNextLessonUrl();
      window.location.href = nextUrl;
    }
    
    if (cancelButton) {
      cancelButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        hideOverlay();
      });
    }
    
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlayShown) {
        hideOverlay();
      }
    });
    
    overlayContainer.addEventListener('click', (e) => {
      if (e.target === overlayContainer) {
        hideOverlay();
      }
    });
    
    // ========================================================
    // SHARED PLAYER NUTZEN (gleiche Instanz wie Block 6!)
    // ========================================================
    if (!window.VideoPlayer) {
      console.warn('[Auto-Play Overlay] VideoPlayer module not available');
      return;
    }
    
    let player;
    try {
      player = await window.VideoPlayer.getSharedPlayer();
    } catch (err) {
      console.warn('[Auto-Play Overlay] Could not get player:', err);
      return;
    }
    
    // Video zu Ende
    player.on('ended', () => {
      videoEnded = true;
      if (nextLessonSlug && nextLessonSlug.trim() !== '') {
        setTimeout(() => {
          showOverlay();
        }, 500);
      }
    });
    
    // User spult zurück
    player.on('seeked', async (data) => {
      if (videoEnded) return;
      if (!overlayShown) return;
      
      try {
        const duration = await player.getDuration();
        const currentTime = data.seconds;
        
        if (duration - currentTime > 5) {
          videoEnded = false;
          hideOverlay();
        }
      } catch {}
    });
    
    // User spielt erneut ab
    player.on('play', () => {
      if (videoEnded && overlayShown) {
        hideOverlay();
        videoEnded = false;
      }
    });
    
  } catch (err) {
    console.warn('[Auto-Play Overlay] Error:', err);
  }
});
</script>


<!-- ====================================================== -->
<!-- BLOCK 8: TODO SYSTEM                                   -->
<!-- ====================================================== -->
<script>
document.addEventListener('DOMContentLoaded', async () => {
  // DRIP CONTENT CHECK: Nicht initialisieren wenn Lektion gesperrt
  if (window.__lessonLocked === null && window.__lessonLockChecked) {
    await window.__lessonLockChecked;
  }
  
  if (window.__lessonLocked === true) {
    console.log('Todo System: Lektion ist gesperrt, Todos werden nicht initialisiert');
    return;
  }
  
  const container = document.querySelector('[data-lesson-id]');
  const courseEl  = document.querySelector('[data-course-id]') || document.querySelector('[data-lesson]');
  if (!container || !courseEl) return;

  const courseId = courseEl.getAttribute('data-course-id') || 'unknown-course';
  const lessonId = container.getAttribute('data-lesson-id') || 'unknown-lesson';
  const todosEls = Array.from(container.querySelectorAll('[data-role="todo"][data-todo-id]'));
  if (!todosEls.length) return;

  const keyForCourse = (c) => `todos:course:${c}`;
  const loadCourse   = (c) => { try { return JSON.parse(localStorage.getItem(keyForCourse(c)) || '{}') || {}; } catch { return {}; } };
  const saveCourse   = (c, obj) => { try { localStorage.setItem(keyForCourse(c), JSON.stringify(obj)); } catch {} };

  // Manual Override Helpers
  const manualOverrideKey = `${keyForCourse(courseId)}:manual-override`;
  const loadManualOverrides = () => { try { return JSON.parse(localStorage.getItem(manualOverrideKey) || '{}') || {}; } catch { return {}; } };
  const saveManualOverrides = (obj) => { try { localStorage.setItem(manualOverrideKey, JSON.stringify(obj)); } catch {} };

  let courseState = loadCourse(courseId);
  let manualOverrides = loadManualOverrides();

  // Backend laden
  if (window.learningAPI?.getCourseTodos) {
    try {
      const serverData = await window.learningAPI.getCourseTodos(courseId);
      if (serverData && typeof serverData === 'object') {
        if (serverData.todos) {
          courseState = { ...courseState, ...serverData.todos };
        } else {
          courseState = { ...courseState, ...serverData };
        }
        if (serverData.manualOverrides) {
          manualOverrides = { ...manualOverrides, ...serverData.manualOverrides };
          saveManualOverrides(manualOverrides);
        }
      }
    } catch (error) {
      console.log('Backend todos not available, using local only');
    }
  }

  let lessonState = courseState[lessonId] || {};
  courseState[lessonId] = lessonState;

  todosEls.forEach(el => {
    el.setAttribute('role','checkbox');
    el.setAttribute('tabindex','0');

    const id = el.getAttribute('data-todo-id');

    const apply = (done) => {
      el.classList.toggle('done', !!done);
      el.setAttribute('aria-checked', !!done);
    };
    apply(lessonState[id]);

    const toggle = () => {
      const now = !el.classList.contains('done');
      lessonState[id] = now;
      apply(now);
      scheduleSave();
      
      if (el.getAttribute('data-auto-complete') === 'video') {
        if (!manualOverrides[lessonId]) manualOverrides[lessonId] = {};
        manualOverrides[lessonId][id] = true;
        saveManualOverrides(manualOverrides);
        
        if (window.learningAPI?.saveTodoOverride) {
          try {
            window.learningAPI.saveTodoOverride(courseId, lessonId, id, true)
              .catch(err => console.log('Failed to save override to backend:', err));
          } catch (error) {
            console.log('saveTodoOverride not available');
          }
        }
      }
    };

    el.addEventListener('click', toggle);
    el.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
    });
  });

  let t = null;
  function scheduleSave(){
    clearTimeout(t);
    t = setTimeout(async () => {
      saveCourse(courseId, courseState);
      if (window.learningAPI?.saveCourseTodos) {
        try { 
          await window.learningAPI.saveCourseTodos(courseId, courseState); 
        } catch (error) {
          console.log('Failed to save todos to backend:', error);
        }
      }
    }, 250);
  }
});
</script>


<!-- ====================================================== -->
<!-- BLOCK 9: LESSON PROGRESS BARS (Liste)                  -->
<!-- ====================================================== -->
<script>
// Helper-Funktion zum Parsen von Zeitangaben
function parseDuration(v){
  if (!v) return 0;
  if (/^\d+$/.test(v)) return parseInt(v,10);
  const parts = v.split(':').map(n=>parseInt(n,10)||0);
  if (parts.length===2){ let [m,s]=parts; m+=Math.floor(s/60); s%=60; return m*60+s; }
  if (parts.length===3){ let [h,m,s]=parts; m+=Math.floor(s/60); s%=60; return h*3600+m*60+s; }
  return 0;
}

document.addEventListener('DOMContentLoaded', () => {
  const KEY = 'progressByLesson';

  function getSlugFromItem(item){
    const s = item.getAttribute('data-lesson-id');
    if (s) return s;
    const a = item.querySelector('a[href]');
    if (!a) return null;
    try {
      const p = new URL(a.href, location.origin).pathname;
      const parts = decodeURIComponent(p).replace(/\/+$/,'').split('/').filter(Boolean);
      return parts.at(-1) || null;
    } catch{ return null; }
  }

  function apply(scope=document){
    let map={}; 
    try{ map=JSON.parse(localStorage.getItem(KEY)||'{}'); }catch{}
    
    // Hole den aktuellen Kurs
    const courseEl = document.querySelector('[data-course-id]') || document.querySelector('[data-lesson]');
    const currentCourseSlug = courseEl ? courseEl.getAttribute('data-course-id') : null;
    
    // Berechne zeitbasierten Kurs-Fortschritt
    let courseProgress = 0;
    if (currentCourseSlug && courseEl) {
      const courseTotalDuration = parseDuration(courseEl.getAttribute('data-total-duration') || '0');
      
      if (courseTotalDuration > 0) {
        let totalWatchedSeconds = 0;
        
        Object.values(map).forEach(lessonData => {
          if (lessonData.courseSlug === currentCourseSlug) {
            const watchedSec = Math.min(lessonData.sec || 0, lessonData.dur || lessonData.sec || 0);
            totalWatchedSeconds += watchedSec;
          }
        });
        
        courseProgress = Math.min(100, Math.round((totalWatchedSeconds / courseTotalDuration) * 100));
      } else {
        const courseLessons = Object.entries(map).filter(([_, data]) => 
          data.courseSlug === currentCourseSlug
        );
        
        if (courseLessons.length > 0) {
          const totalProgress = courseLessons.reduce((sum, [_, data]) => 
            sum + (data.percent || 0), 0
          );
          courseProgress = Math.round(totalProgress / courseLessons.length);
        }
      }
    }
    
    scope.querySelectorAll('[data-lesson-id], .lesson-item').forEach(item=>{
      const slug = getSlugFromItem(item);
      if (!slug) return;

      const entry = map[slug];
      const fill  = item.querySelector('[data-progress-fill]');
      const label = item.querySelector('[data-progress-label]');
      const bar   = item.querySelector('.f_m-progress');

      const lessonProgress = entry ? (entry.percent|0) : 0;
      const p = Math.max(0, Math.min(100, courseProgress));

      if (fill){
        fill.style.flexBasis = p + '%';
        fill.style.width     = p + '%';
        fill.style.setProperty('width', p + '%', 'important');
      }
      if (label){
        label.textContent = p + '%';
        if (bar) bar.setAttribute('aria-valuetext', p + '%');
      }
      if (bar)  bar.setAttribute('aria-valuenow', p);

      item.dataset.progress = p;
      item.classList.toggle('done', lessonProgress >= 95);
      item.classList.toggle('is-zero', lessonProgress === 0);
    });
  }

  apply();

  // Handle dynamic content
  document.querySelectorAll('.f_m-wrapper-more-lections.scroll, [data-progress-scope]').forEach(sc=>{
    const vis = () => getComputedStyle(sc).display!=='none' && sc.offsetParent!==null;
    if (vis()) return;
    const mo = new MutationObserver(()=>{ if (vis()) { mo.disconnect(); setTimeout(()=>apply(sc),50); }});
    mo.observe(document.documentElement,{attributes:true,subtree:true,attributeFilter:['class','style']});
  });

  (window.Webflow ||= []).push(() => setTimeout(() => apply(), 100));
});
</script>


<!-- ====================================================== -->
<!-- BLOCK 10: LESSONS LIST SCROLLER                        -->
<!-- ====================================================== -->
<script>
(function(){
  var SCROLLER_SEL = '.f_m-wrapper-more-lections.scroll';
  var ITEM_SEL     = '.f_m-link-lections';
  var ACTIVE_CLASS = 'active';
  var POS_INDEX    = 2;
  
  var hasScrolledToActive = false;
  var scrollerWasVisible = false;

  function isVisible(el){
    if (!el) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (el.clientHeight === 0 && el.getClientRects().length === 0) return false;
    var n = el.parentElement;
    while (n){
      var s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
      n = n.parentElement;
    }
    return true;
  }
  
  function whenVisible(el, cb){
    if (isVisible(el)) { cb(); return; }
    var mo = new MutationObserver(function(){
      if (isVisible(el)) { mo.disconnect(); ro && ro.disconnect(); setTimeout(cb, 60); }
    });
    mo.observe(document.documentElement, { attributes:true, subtree:true, attributeFilter:['style','class'] });
    var ro = ('ResizeObserver' in window) ? new ResizeObserver(function(){
      if (isVisible(el)) { mo.disconnect(); ro.disconnect(); setTimeout(cb, 60); }
    }) : null;
    if (ro) ro.observe(el);
  }

  function getCurrentSlug(){
    var el = document.querySelector('[data-current-lesson]');
    var v = el && el.getAttribute('data-current-lesson');
    if (v) return v;
    var path = decodeURIComponent(location.pathname).replace(/\/+$/, '');
    var parts = path.split('/').filter(Boolean);
    return parts[parts.length - 1] || null;
  }
  
  function slugFromLink(a){
    var s = a.getAttribute('data-lesson-id');
    if (s) return s;
    try {
      var p = new URL(a.href, location.origin).pathname;
      p = decodeURIComponent(p).replace(/\/+$/, '').split('/').filter(Boolean);
      return p[p.length - 1] || null;
    } catch(e){ return null; }
  }
  
  function measureTopInside(el, scroller){
    var a = el.getBoundingClientRect();
    var c = scroller.getBoundingClientRect();
    return (a.top - c.top) + scroller.scrollTop;
  }

  function run(smooth){
    var scroller = document.querySelector(SCROLLER_SEL);
    if (!scroller || !isVisible(scroller)) return;
    
    if (hasScrolledToActive) return;

    var currentSlug = getCurrentSlug();
    if (!currentSlug) return;

    var links = Array.prototype.slice.call(scroller.querySelectorAll(ITEM_SEL));
    if (!links.length) return;

    var items = links.map(function(a){ return { el:a, slug: slugFromLink(a) }; })
                     .filter(function(it){ return !!it.slug; });

    var idx = items.findIndex(function(it){ return it.slug === currentSlug; });
    if (idx < 0){
      idx = items.findIndex(function(it){
        try {
          var a = new URL(it.el.href, location.origin).pathname.replace(/\/+$/, '');
          var b = location.pathname.replace(/\/+$/, '');
          return a === b;
        } catch(e){ return false; }
      });
      if (idx < 0) return;
    }

    items.forEach(function(it){ it.el.classList.remove(ACTIVE_CLASS); });
    items[idx].el.classList.add(ACTIVE_CLASS);

    var startIdxDesired = Math.max(0, idx - POS_INDEX);
    scroller.scrollTop = 0;

    var tops = items.map(function(it){ return measureTopInside(it.el, scroller); });
    var maxScroll = scroller.scrollHeight - scroller.clientHeight;

    var maxStartIdx = 0;
    for (var i=0; i<tops.length; i++){
      if (tops[i] <= maxScroll) maxStartIdx = i; else break;
    }

    var startIdx = Math.min(startIdxDesired, maxStartIdx);
    var target = Math.min(Math.max(0, tops[startIdx]), maxScroll);

    if (scroller.scrollHeight > scroller.clientHeight) {
      scroller.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
      hasScrolledToActive = true;
    }
  }
  
  function resetScrollFlag(){
    var scroller = document.querySelector(SCROLLER_SEL);
    if (!scroller) return;
    
    var checkVisibility = function(){
      var currentlyVisible = isVisible(scroller);
      
      if (scrollerWasVisible && !currentlyVisible) {
        hasScrolledToActive = false;
      }
      
      scrollerWasVisible = currentlyVisible;
    };
    
    setInterval(checkVisibility, 500);
  }

  function boot(){
    var scroller = document.querySelector(SCROLLER_SEL);
    if (!scroller) return;

    whenVisible(scroller, function(){
      if (!hasScrolledToActive) {
        run(false);
        requestAnimationFrame(function(){ run(true); });
        setTimeout(function(){ run(true); }, 400);
        
        var imgs = scroller.querySelectorAll('img');
        var pending = 0; 
        imgs.forEach(function(img){ if (!img.complete) pending++; });
        
        if (pending){
          var done = 0;
          imgs.forEach(function(img){
            img.addEventListener('load', function(){ 
              if (++done >= pending && !hasScrolledToActive) run(true); 
            }, { once:true });
          });
        }
      }
    });
    
    resetScrollFlag();
  }

  document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('load', boot);
  window.addEventListener('pageshow', boot);
})();
</script>


<!-- ====================================================== -->
<!-- BLOCK 11: ALT-GATING (DEAKTIVIERT)                     -->
<!-- ====================================================== -->
<style>
  html.ms-checking [data-if="has-access"] { visibility: hidden; }
</style>

<script>
window.__getFreshMember = window.__getFreshMember || (async function(){
  if (window.memberstack?.getCurrentMember) {
    const { data: member } = await window.memberstack.getCurrentMember();
    return member || null;
  }
  if (window.$memberstackDom?.getCurrentMember) {
    const { data: member } = await window.$memberstackDom.getCurrentMember();
    return member || null;
  }
  if (window.Memberstack?.onReady)  return (await window.Memberstack.onReady()).member || null;
  if (window.MemberStack?.onReady)  return (await window.MemberStack.onReady()).member || null;
  throw new Error('Memberstack nicht geladen');
});
</script>

<script>
(async () => {
  // Alt-Gating deaktiviert - Bundle-Gating übernimmt
  return;

  const marker = document.querySelector('[data-ms-required-plan]');
  if (!marker) return;

  if (/[?&]preview=1\b/.test(location.search)) return;

  document.documentElement.classList.add('ms-checking');

  const reqId   = (marker.getAttribute('data-ms-required-plan')||'').trim();
  const reqName = (marker.getAttribute('data-ms-required-plan-name')||'').trim().toLowerCase();
  const sales   = marker.getAttribute('data-sales-url') || '/kaufen';
  const ACTIVE  = new Set(['active','trial','trialing','paid']);

  const allAccessAttr = (
    document.querySelector('[data-ms-all-access]')?.getAttribute('data-ms-all-access') ||
    marker.getAttribute('data-ms-allow-also') || ''
  );
  const ALL_ACCESS       = new Set(allAccessAttr.split(',').map(s=>s.trim()).filter(Boolean));
  const ALL_ACCESS_NAMES = new Set(Array.from(ALL_ACCESS).map(s => s.toLowerCase()));

  function hasPlan(member){
    const raw = [].concat(member?.planConnections||[], member?.memberships||[], member?.plans||[]);
    const ids   = new Set();
    const names = new Set();
    raw.forEach(p=>{
      if(!p) return;
      const st=(p.status||p.state||'').toLowerCase();
      if(st && !ACTIVE.has(st)) return;
      if(typeof p==='string'){ ids.add(String(p)); return; }
      if(p.id)       ids.add(String(p.id));
      if(p.planId)   ids.add(String(p.planId));
      if(p.plan_id)  ids.add(String(p.plan_id));
      if(p.name)     names.add(String(p.name).toLowerCase());
      if(p.slug)     names.add(String(p.slug).toLowerCase());
      if(p.planSlug) names.add(String(p.planSlug).toLowerCase());
    });

    const okCourse = (reqId && ids.has(reqId)) || (reqName && names.has(reqName));
    const okAll    = Array.from(ALL_ACCESS).some(id => ids.has(id)) ||
                     Array.from(ALL_ACCESS_NAMES).some(n => names.has(n));
    return okCourse || okAll;
  }

  let member = null;
  try { member = await window.__getFreshMember(); } catch(e){}

  const justBought = /[?&]justBought=1\b/.test(location.search);
  if (!member && !justBought){
    window.location.replace(sales);
    return;
  }

  if (member && hasPlan(member)) {
    document.documentElement.classList.remove('ms-checking');
    return;
  }

  if (justBought){
    let waited=0;
    while(waited<8000){
      await new Promise(r=>setTimeout(r,600));
      waited+=600;
      try { member = await window.__getFreshMember(); } catch{}
      if (member && hasPlan(member)) { 
        document.documentElement.classList.remove('ms-checking');
        return;
      }
    }
  }

  window.location.replace(sales);
})();
</script>
