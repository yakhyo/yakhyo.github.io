---
layout: landing
permalink: /
description: "Yakhyokhuja Valikhujaev is an AI Software Engineer working across Computer Vision, LLMs, and multimodal AI."
custom_css: landing
custom_js: landing
---

<div class="landing-page">
    <div class="profile">
        <div class="profile-photo-frame">
            <img src="{{ site.baseurl }}/assets/images/avatar.webp"
                 alt="Yakhyokhuja Valikhujaev — AI Software Engineer"
                 class="profile-photo"
                 width="150" height="150"
                 fetchpriority="high">
        </div>
        <div class="profile-info">
            <div class="whoami" aria-hidden="true"><span class="whoami-prompt">$</span> whoami</div>
            <h1 class="name">Yakhyokhuja Valikhujaev</h1>
            <div class="title" data-words='{{ site.landing_title_words | jsonify }}'>{{ site.landing_title }}</div>
        </div>
        <div class="social-links">
            {% include social-links.html links="github scholar huggingface email youtube telegram" %}
        </div>
    </div>
    <div class="description">
        {{ site.description }}
    </div>
    <div class="buttons">
        <a href="{{ site.baseurl }}/blog" class="read-blog">Read the blog{% include icon.html name="arrow-right" %}</a>
        <a href="{{ site.baseurl }}/about" class="about-me">About me</a>
    </div>

</div>

<a href="#experience" class="scroll-down-btn" aria-label="Scroll to experience">
    <span class="scroll-dot"></span>
</a>

<div class="timeline-section" id="experience">
    <h2 class="timeline-section-title">Experience</h2>
    {% include timeline.html %}
</div>
