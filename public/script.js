document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // LOGIN
    // ==========================================

    const loginForm =
        document.getElementById("loginForm");

    if (loginForm) {

        loginForm.addEventListener(
            "submit",
            async (event) => {

                event.preventDefault();

                const email =
                    document.getElementById(
                        "loginEmail"
                    ).value.trim();

                const password =
                    document.getElementById(
                        "loginPassword"
                    ).value;

                const message =
                    document.getElementById(
                        "loginMessage"
                    );

                try {

                    const response =
                        await fetch(
                            "/api/login",
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },
                                body: JSON.stringify({
                                    email,
                                    password
                                })
                            }
                        );

                    const data =
                        await response.json();

                    if (!response.ok) {
                        throw new Error(
                            data.error
                        );
                    }

                    window.location.href = "/";

                } catch (error) {

                    message.textContent =
                        error.message;

                    message.className =
                        "auth-message error";
                }

            }
        );

    }


    // ==========================================
    // REGISTER
    // ==========================================

    const registerForm =
        document.getElementById(
            "registerForm"
        );

    if (registerForm) {

        registerForm.addEventListener(
            "submit",
            async (event) => {

                event.preventDefault();

                const name =
                    document.getElementById(
                        "registerName"
                    ).value.trim();

                const email =
                    document.getElementById(
                        "registerEmail"
                    ).value.trim();

                const password =
                    document.getElementById(
                        "registerPassword"
                    ).value;

                const message =
                    document.getElementById(
                        "registerMessage"
                    );

                try {

                    const response =
                        await fetch(
                            "/api/register",
                            {
                                method: "POST",
                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },
                                body: JSON.stringify({
                                    name,
                                    email,
                                    password
                                })
                            }
                        );

                    const data =
                        await response.json();

                    if (!response.ok) {
                        throw new Error(
                            data.error
                        );
                    }

                    window.location.href = "/";

                } catch (error) {

                    message.textContent =
                        error.message;

                    message.className =
                        "auth-message error";
                }

            }
        );

    }


    // ==========================================
    // LOGOUT
    // ==========================================

    const logoutBtn =
        document.getElementById(
            "logoutBtn"
        );

    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            async () => {

                await fetch(
                    "/api/logout",
                    {
                        method: "POST"
                    }
                );

                window.location.href =
                    "/login";
            }
        );

    }


    // ==========================================
    // PRODUCT DESIGNER
    // ==========================================

    const promptInput =
        document.getElementById("prompt");

    const generateBtn =
        document.getElementById(
            "generateBtn"
        );

    const preview =
        document.getElementById("preview");

    const categoryInput =
        document.getElementById(
            "category"
        );

    const styleInput =
        document.getElementById(
            "style"
        );


    if (
        promptInput &&
        generateBtn &&
        preview
    ) {

        generateBtn.addEventListener(
            "click",
            generateDesign
        );

    }


    // ==========================================
    // VOICE INPUT
    // ==========================================

    const voiceBtn =
        document.getElementById(
            "voiceBtn"
        );

    const voiceStatus =
        document.getElementById(
            "voiceStatus"
        );


    let recognition = null;


    if (
        voiceBtn &&
        voiceStatus
    ) {

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;


        if (!SpeechRecognition) {

            voiceBtn.disabled = true;

            voiceStatus.textContent =
                "Voice input is not supported. Please use Google Chrome.";

        } else {

            recognition =
                new SpeechRecognition();

            recognition.continuous = false;

            recognition.interimResults = true;

            recognition.lang = "en-IN";


            voiceBtn.addEventListener(
                "click",
                () => {

                    try {

                        recognition.start();

                    } catch (error) {

                        console.log(error);

                    }

                }
            );


            recognition.onstart = () => {

                voiceBtn.classList.add(
                    "listening"
                );

                voiceStatus.textContent =
                    "🎙 Listening... Speak your product idea.";

            };


            recognition.onresult =
                (event) => {

                    let transcript = "";

                    for (
                        let i = event.resultIndex;
                        i < event.results.length;
                        i++
                    ) {

                        transcript +=
                            event.results[i][0]
                                .transcript;

                    }

                    promptInput.value =
                        transcript;

                };


            recognition.onend = () => {

                voiceBtn.classList.remove(
                    "listening"
                );

                voiceStatus.textContent =
                    "Voice input completed.";

            };


            recognition.onerror =
                (event) => {

                    voiceBtn.classList.remove(
                        "listening"
                    );

                    if (
                        event.error ===
                        "not-allowed"
                    ) {

                        voiceStatus.textContent =
                            "Microphone permission was denied.";

                    } else {

                        voiceStatus.textContent =
                            "Voice input could not be completed.";

                    }

                };

        }

    }


    // ==========================================
    // GENERATE DESIGN
    // ==========================================

    async function generateDesign() {

        const prompt =
            promptInput.value.trim();

        const category =
            categoryInput.value;

        const style =
            styleInput.value;


        if (!prompt) {

            alert(
                "Please describe your product first."
            );

            promptInput.focus();

            return;
        }


        generateBtn.disabled = true;

        generateBtn.innerHTML =
            "✨ Creating Design...";


        preview.innerHTML = `

            <div class="preview-content">

                <div class="preview-icon">
                    ✨
                </div>

                <h3>
                    AI is designing your product...
                </h3>

                <p>
                    Understanding your requirements
                    and preparing the concept.
                </p>

            </div>

        `;


        try {

            const response =
                await fetch(
                    "/api/design",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            prompt: prompt,

                            category: category,

                            style: style,

                            color:
                                "As described in prompt"

                        })
                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "Design generation failed."
                );

            }


            displayProductResult(data);


        } catch (error) {

            console.error(error);

            preview.innerHTML = `

                <div class="preview-content">

                    <div class="preview-icon">
                        ⚠️
                    </div>

                    <h3>
                        Something went wrong
                    </h3>

                    <p>
                        ${escapeHTML(
                            error.message
                        )}
                    </p>

                </div>

            `;

        }


        generateBtn.disabled = false;

        generateBtn.innerHTML =
            `
            <span>✦</span>
            Generate Product Design
            <span>→</span>
            `;
    }


    // ==========================================
    // DISPLAY RESULT
    // ==========================================

    function displayProductResult(data) {

        preview.innerHTML = `

            <div class="product-result">

                <div class="result-title">

                    <div>

                        <span class="small-title">
                            ✦ AI PRODUCT CONCEPT
                        </span>

                        <h2>
                            ${escapeHTML(
                                data.name
                            )}
                        </h2>

                    </div>

                </div>


                <div class="result-tags">

                    <span>
                        ${escapeHTML(
                            data.category
                        )}
                    </span>

                    <span>
                        ${escapeHTML(
                            data.style
                        )}
                    </span>

                </div>


                <div class="result-section">

                    <h3>
                        Product Description
                    </h3>

                    <p>
                        ${escapeHTML(
                            data.description
                        )}
                    </p>

                </div>


                <div class="result-section">

                    <h3>
                        Recommended Material
                    </h3>

                    <p>
                        ${escapeHTML(
                            data.material
                        )}
                    </p>

                </div>


                <div class="result-section">

                    <h3>
                        Key Features
                    </h3>

                    <ul>

                        ${
                            data.features
                                .map(
                                    feature =>
                                        `
                                        <li>
                                            ${escapeHTML(
                                                feature
                                            )}
                                        </li>
                                        `
                                )
                                .join("")
                        }

                    </ul>

                </div>


                <div class="result-section">

                    <h3>
                        Design Suggestions
                    </h3>

                    <ul>

                        ${
                            data.designSuggestions
                                .map(
                                    suggestion =>
                                        `
                                        <li>
                                            ${escapeHTML(
                                                suggestion
                                            )}
                                        </li>
                                        `
                                )
                                .join("")
                        }

                    </ul>

                </div>


                <div class="design-process">

                    <h3>
                        How a Designer Can Design It
                    </h3>

                    <p class="process-intro">
                        Follow these steps to turn
                        the idea into a real product concept.
                    </p>


                    <div class="process-list">

                        ${
                            data.designProcess
                                .map(
                                    (step, index) =>
                                        `
                                        <div class="process-step">

                                            <div class="step-number">
                                                ${
                                                    index + 1
                                                }
                                            </div>

                                            <div>

                                                <h4>
                                                    Step ${
                                                        index + 1
                                                    }
                                                </h4>

                                                <p>
                                                    ${escapeHTML(
                                                        step
                                                    )}
                                                </p>

                                            </div>

                                        </div>
                                        `
                                )
                                .join("")
                        }

                    </div>

                </div>


                <div class="result-saved">

                    ✓ Design saved to
                    <a href="/history">
                        My History
                    </a>

                </div>

            </div>

        `;

    }


    // ==========================================
    // HISTORY
    // ==========================================

    const historyContainer =
        document.getElementById(
            "historyContainer"
        );


    if (historyContainer) {

        loadHistory();

    }


    async function loadHistory() {

        try {

            const response =
                await fetch(
                    "/api/history"
                );


            if (response.status === 401) {

                window.location.href =
                    "/login";

                return;
            }


            const designs =
                await response.json();


            if (
                !designs ||
                designs.length === 0
            ) {

                historyContainer.innerHTML = `

                    <div class="empty-history">

                        <div>
                            ✦
                        </div>

                        <h3>
                            No Designs Yet
                        </h3>

                        <p>
                            Create your first product
                            design from the Designer page.
                        </p>

                        <a
                            href="/#designer"
                            class="generate-btn"
                        >
                            Create Design →
                        </a>

                    </div>

                `;

                return;
            }


            historyContainer.innerHTML =
                designs.map(
                    design => `

                    <div
                        class="history-card"
                        onclick="
                            openDesign(
                                ${design.id}
                            )
                        "
                    >

                        <div class="history-card-icon">
                            ✦
                        </div>

                        <div class="history-info">

                            <h3>
                                ${escapeHTML(
                                    design.name ||
                                    design.prompt
                                )}
                            </h3>

                            <p>
                                ${escapeHTML(
                                    design.prompt
                                )}
                            </p>

                            <div
                                class="history-tags"
                            >

                                <span>
                                    ${escapeHTML(
                                        design.category
                                    )}
                                </span>

                                <span>
                                    ${escapeHTML(
                                        design.style
                                    )}
                                </span>

                            </div>

                            <small>
                                ${escapeHTML(
                                    design.created_at
                                )}
                            </small>

                        </div>


                        <button
                            class="delete-btn"
                            onclick="
                                event.stopPropagation();
                                deleteDesign(
                                    ${design.id}
                                )
                            "
                        >
                            🗑
                        </button>

                    </div>

                `
                ).join("");


        } catch (error) {

            console.error(
                "History error:",
                error
            );

        }

    }


    // ==========================================
    // OPEN DESIGN
    // ==========================================

    window.openDesign =
        function(id) {

            window.location.href =
                `/design/${id}`;

        };


    // ==========================================
    // DELETE DESIGN
    // ==========================================

    window.deleteDesign =
        async function(id) {

            const confirmed =
                confirm(
                    "Delete this design?"
                );


            if (!confirmed) {
                return;
            }


            try {

                const response =
                    await fetch(
                        `/api/history/${id}`,
                        {
                            method: "DELETE"
                        }
                    );


                if (response.ok) {

                    loadHistory();

                }

            } catch (error) {

                console.error(error);

            }

        };


    // ==========================================
    // DESIGN DETAILS PAGE
    // ==========================================

    const designDetails =
        document.getElementById(
            "designDetails"
        );


    if (designDetails) {

        loadDesignDetails();

    }


    async function loadDesignDetails() {

        const parts =
            window.location.pathname
                .split("/");

        const designId =
            parts[parts.length - 1];


        try {

            const response =
                await fetch(
                    `/api/history/${designId}`
                );


            if (!response.ok) {

                throw new Error(
                    "Design not found."
                );

            }


            const data =
                await response.json();


            designDetails.innerHTML = `

                <div class="design-detail-card">

                    <span class="small-title">
                        ✦ SAVED PRODUCT DESIGN
                    </span>

                    <h1>
                        ${escapeHTML(
                            data.name
                        )}
                    </h1>


                    <div class="result-tags">

                        <span>
                            ${escapeHTML(
                                data.category
                            )}
                        </span>

                        <span>
                            ${escapeHTML(
                                data.style
                            )}
                        </span>

                    </div>


                    <div class="detail-prompt">

                        <h3>
                            Original Prompt
                        </h3>

                        <p>
                            ${escapeHTML(
                                data.prompt
                            )}
                        </p>

                    </div>


                    <div class="result-section">

                        <h3>
                            Product Description
                        </h3>

                        <p>
                            ${escapeHTML(
                                data.description
                            )}
                        </p>

                    </div>


                    <div class="result-section">

                        <h3>
                            Recommended Material
                        </h3>

                        <p>
                            ${escapeHTML(
                                data.material
                            )}
                        </p>

                    </div>


                    <div class="result-section">

                        <h3>
                            Key Features
                        </h3>

                        <ul>

                            ${
                                data.features
                                    .map(
                                        item =>
                                            `
                                            <li>
                                                ${escapeHTML(
                                                    item
                                                )}
                                            </li>
                                            `
                                    )
                                    .join("")
                            }

                        </ul>

                    </div>


                    <div class="result-section">

                        <h3>
                            Design Suggestions
                        </h3>

                        <ul>

                            ${
                                data.designSuggestions
                                    .map(
                                        item =>
                                            `
                                            <li>
                                                ${escapeHTML(
                                                    item
                                                )}
                                            </li>
                                            `
                                    )
                                    .join("")
                            }

                        </ul>

                    </div>


                    <div class="design-process">

                        <h3>
                            How a Designer Can Design It
                        </h3>

                        <div class="process-list">

                            ${
                                data.designProcess
                                    .map(
                                        (step, index) =>
                                            `
                                            <div
                                                class="process-step"
                                            >

                                                <div
                                                    class="step-number"
                                                >
                                                    ${
                                                        index + 1
                                                    }
                                                </div>

                                                <div>

                                                    <h4>
                                                        Step ${
                                                            index + 1
                                                        }
                                                    </h4>

                                                    <p>
                                                        ${escapeHTML(
                                                            step
                                                        )}
                                                    </p>

                                                </div>

                                            </div>
                                            `
                                    )
                                    .join("")
                            }

                        </div>

                    </div>


                    <small class="created-date">

                        Created:
                        ${escapeHTML(
                            data.created_at
                        )}

                    </small>

                </div>

            `;

        } catch (error) {

            designDetails.innerHTML = `

                <div class="empty-history">

                    <h3>
                        ${escapeHTML(
                            error.message
                        )}
                    </h3>

                    <a href="/history">
                        ← Back to History
                    </a>

                </div>

            `;

        }

    }


    // ==========================================
    // HTML SECURITY
    // ==========================================

    function escapeHTML(text) {

        const div =
            document.createElement("div");

        div.textContent =
            text ?? "";

        return div.innerHTML;

    }

});