
document.addEventListener("DOMContentLoaded", async () => {

    const body = document.body;

    // =====================================
    // 1. CURSOR LIGHT
    // =====================================

    const cursorLight = document.createElement("div");
    cursorLight.className = "cursor-light";
    body.appendChild(cursorLight);

    let mouseX = 0;
    let mouseY = 0;
    let lightX = 0;
    let lightY = 0;

    document.addEventListener("mousemove", (event) => {
        mouseX = event.clientX;
        mouseY = event.clientY;
    });

    function animateCursor() {
        lightX += (mouseX - lightX) * 0.12;
        lightY += (mouseY - lightY) * 0.12;

        cursorLight.style.left = `${lightX}px`;
        cursorLight.style.top = `${lightY}px`;

        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // =====================================
    // 2. SCROLL ANIMATION
    // =====================================

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("show-motion");
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });

    function activateMotion() {
        const elements = document.querySelectorAll(
            ".section-label, .about-content, .info-item, " +
            ".project-card, .contact h2, .contact-grid"
        );

        elements.forEach((element) => {
            if (!element.classList.contains("motion-hidden") &&
                !element.classList.contains("show-motion")) {
                element.classList.add("motion-hidden");
            }

            observer.observe(element);
        });
    }

    // =====================================
    // 3. PROJECT HOVER
    // =====================================

    function activateProjectHover() {
        document.querySelectorAll(".project-card").forEach((card) => {

            if (card.dataset.hoverReady) return;
            card.dataset.hoverReady = "true";

            card.addEventListener("mousemove", (event) => {
                const rect = card.getBoundingClientRect();

                const x = (event.clientX - rect.left - rect.width / 2) / 15;
                const y = (event.clientY - rect.top - rect.height / 2) / 15;

                card.style.transform =
                    `translate(${x}px, ${y}px) scale(1.02)`;
            });

            card.addEventListener("mouseleave", () => {
                card.style.transform = "";
            });

        });
    }

    // =====================================
    // 4. LOAD PROFILE PHOTO FROM SUPABASE
    // =====================================

    async function loadProfilePhoto() {

        const container = document.querySelector(".profile-photo");

        if (!container || typeof supabaseClient === "undefined") {
            console.error("Profile container or Supabase client unavailable.");
            return;
        }

        try {
            const { data, error } = await supabaseClient
                .storage
                .from("project-images")
                .list("profile");

            if (error) throw error;

            const photoExists = (data || []).some(
                file => file.name === "profile-photo"
            );

            if (!photoExists) {
                console.warn("Profile photo has not been uploaded.");
                return;
            }

            const { data: publicData } = supabaseClient
                .storage
                .from("project-images")
                .getPublicUrl("profile/profile-photo");

            const image = document.createElement("img");

            image.src = publicData.publicUrl + "?t=" + Date.now();
            image.alt = "Hadhayuun Adam profile photo";
            image.loading = "eager";

            image.onload = () => {
                container.replaceChildren(image);
                container.classList.add("has-image");
            };

            image.onerror = () => {
                console.error("Unable to display profile photo.");
            };

        } catch (error) {
            console.error("Failed to load profile photo:", error);
        }
    }

    // =====================================
    // 5. LOAD PROJECTS FROM SUPABASE
    // =====================================

    async function loadPortfolioProjects() {

        const worksGrid = document.querySelector(".works-grid");

        if (!worksGrid) return;

        worksGrid.innerHTML =
            '<p class="project-loading">Loading projects...</p>';

        if (typeof supabaseClient === "undefined") {
            worksGrid.innerHTML =
                '<p>Database connection is unavailable.</p>';

            console.error("Supabase client was not found.");
            return;
        }

        const { data, error } = await supabaseClient
            .from("projects")
            .select(`
                id,
                title,
                slug,
                category,
                short_description,
                cover_image_url
            `)
            .eq("status", "published")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Failed to load projects:", error);

            worksGrid.innerHTML =
                '<p>Unable to load projects. Please try again later.</p>';

            return;
        }

        if (!data || data.length === 0) {
            worksGrid.innerHTML =
                '<p class="project-loading">Projects will be available soon.</p>';

            return;
        }

        worksGrid.innerHTML = data.map((project) => {

            const title = escapeHTML(project.title);

            const category = escapeHTML(
                project.category || "Creative Project"
            );

            const description = escapeHTML(
                project.short_description || ""
            );

            const slug = encodeURIComponent(project.slug);

            const destination = `project.html?slug=${slug}`;

            const image = project.cover_image_url
                ? `<img src="${escapeHTML(project.cover_image_url)}"
                       alt="${title}"
                       loading="lazy">`
                : "";

            return `
                <a href="${destination}" class="project-card">

                    <div class="project-image">
                        ${image}
                    </div>

                    <div class="project-info">
                        <h3>${title}</h3>
                        <p>${category}</p>

                        ${description
                            ? `<p>${description}</p>`
                            : ""
                        }
                    </div>

                </a>
            `;

        }).join("");

        activateMotion();
        activateProjectHover();
    }

    // =====================================
    // 6. SAFE HTML TEXT
    // =====================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // =====================================
    // 7. SMOOTH NAVIGATION
    // =====================================

    document.querySelectorAll('.navigation a[href^="#"]').forEach((link) => {

        link.addEventListener("click", (event) => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (target) {
                event.preventDefault();

                target.scrollIntoView({
                    behavior: "smooth"
                });
            }

        });

    });

    // =====================================
    // 8. INITIALIZE
    // =====================================

    activateMotion();

    await Promise.all([
        loadProfilePhoto(),
        loadPortfolioProjects()
    ]);

    // =====================================
    // 9. BACKGROUND MUSIC PLAYER
    // =====================================

    async function loadBackgroundMusic() {

        if (typeof supabaseClient === "undefined") {
            console.error("Supabase client is unavailable for background music.");
            return;
        }

        try {
            const { data: settings, error } = await supabaseClient
                .from("site_settings")
                .select("music_enabled, music_title, music_storage_path, music_volume")
                .eq("setting_key", "background_music")
                .maybeSingle();

            if (error) throw error;

            if (!settings || !settings.music_enabled || !settings.music_storage_path) {
                return;
            }

            const { data: publicData } = supabaseClient
                .storage
                .from("portfolio-audio")
                .getPublicUrl(settings.music_storage_path);

            if (!publicData || !publicData.publicUrl) {
                throw new Error("Public audio URL could not be created.");
            }

            const player = document.createElement("div");
            player.className = "music-player";
            player.setAttribute("aria-label", "Background music player");

            player.innerHTML = `
                <button class="music-player-button" type="button"
                        aria-label="Play background music" title="Play music">
                    ▶
                </button>

                <div class="music-player-copy">
                    <div class="music-player-label">PORTFOLIO SOUNDTRACK</div>
                    <div class="music-player-title"></div>
                    <div class="music-player-status" aria-live="polite">READY TO PLAY</div>
                </div>

                <input class="music-player-volume" type="range"
                       min="0" max="100" step="1"
                       aria-label="Music volume" title="Music volume">
            `;

            const titleElement = player.querySelector(".music-player-title");
            const statusElement = player.querySelector(".music-player-status");
            const playButton = player.querySelector(".music-player-button");
            const volumeControl = player.querySelector(".music-player-volume");

            titleElement.textContent =
                settings.music_title || "Portfolio Soundtrack";

            const savedVolume = Number(settings.music_volume);

            const initialVolume = Number.isFinite(savedVolume)
                ? Math.min(1, Math.max(0, savedVolume))
                : 0.18;

            volumeControl.value = String(Math.round(initialVolume * 100));

            const audio = new Audio();

            audio.src = publicData.publicUrl + "?t=" + Date.now();
            audio.preload = "none";
            audio.loop = true;
            audio.volume = initialVolume;

            function updatePlayerState() {

                const isPlaying = !audio.paused;

                playButton.textContent = isPlaying ? "Ⅱ" : "▶";

                playButton.setAttribute(
                    "aria-label",
                    isPlaying
                        ? "Pause background music"
                        : "Play background music"
                );

                playButton.title = isPlaying ? "Pause music" : "Play music";

                statusElement.textContent =
                    isPlaying ? "NOW PLAYING" : "PAUSED";
            }

            playButton.addEventListener("click", async () => {

                if (audio.paused) {

                    try {
                        await audio.play();
                        updatePlayerState();

                    } catch (playError) {

                        console.error(
                            "Background music could not be played:",
                            playError
                        );

                        statusElement.textContent = "PLAYBACK UNAVAILABLE";
                    }

                } else {

                    audio.pause();
                    updatePlayerState();

                }

            });

            volumeControl.addEventListener("input", () => {
                audio.volume = Number(volumeControl.value) / 100;
            });

            audio.addEventListener("play", updatePlayerState);
            audio.addEventListener("pause", updatePlayerState);

            audio.addEventListener("error", () => {
                statusElement.textContent = "AUDIO COULD NOT LOAD";
                console.error("Background audio failed to load.");
            });

            document.body.appendChild(player);

        } catch (error) {

            console.error(
                "Failed to load background music settings:",
                error
            );

        }
    }

    await loadBackgroundMusic();

});
