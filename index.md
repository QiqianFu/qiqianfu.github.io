---
title: "About Me"
permalink: /
classes: wide
---

<span id="about-me"></span>
I'm a second-year M.S. student in Computer Science at the [University of Illinois Urbana-Champaign](https://siebelschool.illinois.edu/). I previously earned my bachelor's degree from the [ZJU-UIUC Institute](https://zjui.intl.zju.edu.cn/en).

My interests are **agent RL, agent memory, model routing, data synthesis, and model training and evaluation**: how agents learn from long-term interaction and feedback, and how to build the data and evaluations that make their progress measurable.

## Research Projects

{% include project-list.html projects=site.data.projects.research %}

## Personal Projects

{% include project-list.html projects=site.data.projects.personal %}

## Internship Experience
{: #intern-experience }

{% for experience in site.data.experience %}
<div class="profile-experience">
  <h3>{{ experience.company }}</h3>
  <p class="profile-experience__meta">{{ experience.dates }}</p>
</div>
{% endfor %}
