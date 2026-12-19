import sharp from "sharp";
import fs from "node:fs/promises";
import * as SimpleIcons from "simple-icons";

// Read our configuration and GitHub data
const config = JSON.parse(
  await fs.readFile("profile/config.json", "utf8")  
);

const githubData = JSON.parse(
  await fs.readFile("profile/data/github.json", "utf8")
);

// Create output directory
await fs.mkdir("profile/cards", { recursive: true });

// Escape special characters for XML
function escapeXml(text) {
  return String(text ?? "").replace(/[<>&"']/g, char => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  })[char]);
}

// Theme colours
const themes = {
  light: {
    background: "#FBF3EC",
    border: "#EAD3CC",
    text: "#1E0B0C",
    secondary: "#7A5E5A",
    squares: [
      "#F1E2DD",
      "#F7C6BF",
      "#F08A80",
      "#E1141A",
      "#9A0B10"
    ]
  },

  dark: {
    background: "#140A0B",
    border: "#2E1A1C",
    text: "#FBF3EC",
    secondary: "#A98F8B",
    squares: [
      "#241514",
      "#4A2926",
      "#75443D",
      "#A65F53",
      "#C98270",
      "#E3A58F",
      "#F3C9B4"
    ]
  }
};

// Convert profile photo into pixel art
async function generatePixelAvatar(themeName) {
  const imagePath = "profile/avatar/avatar.jpg";

  const { data } = await sharp(imagePath)
    .resize(40, 40, {
      fit: "cover",
      position: "centre"
    })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const colors = themes[themeName].squares;

  const width = 40;
  const height = 40;
  const totalPixels = width * height;

  // Identify background pixels
  const background = new Array(totalPixels).fill(false);
  const queue = [];

  // Brightness threshold for identifying white background
  const threshold = 240;

  // Check whether a pixel is bright
  function isBright(index) {
    return data[index] >= threshold;
  }

  // Add bright pixels along the image edges
  for (let x = 0; x < width; x++) {
    if (isBright(x)) queue.push(x);

    const bottom = (height - 1) * width + x;

    if (isBright(bottom)) queue.push(bottom);
  }

  for (let y = 0; y < height; y++) {
    const left = y * width;
    const right = y * width + width - 1;

    if (isBright(left)) queue.push(left);
    if (isBright(right)) queue.push(right);
  }

  // Flood fill connected background pixels
  while (queue.length > 0) {
    const index = queue.pop();

    if (background[index]) continue;
    if (!isBright(index)) continue;

    background[index] = true;

    const x = index % width;
    const y = Math.floor(index / width);

    const neighbours = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1]
    ];

    for (const [nx, ny] of neighbours) {
      if (
        nx >= 0 && nx < width &&
        ny >= 0 && ny < height
      ) {
        queue.push(ny * width + nx);
      }
    }
  }

  // Remove small disconnected foreground components
  const visited = new Array(totalPixels).fill(false);

  const minComponentSize = 5;

  for (let i = 0; i < totalPixels; i++) {

    if (background[i] || visited[i]) continue;

    const component = [i];
    const stack = [i];

    visited[i] = true;

    while (stack.length > 0) {
      const current = stack.pop();

      const x = current % width;
      const y = Math.floor(current / width);

      // Check all 8 neighbouring pixels
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {

          if (dx === 0 && dy === 0) continue;

          const nx = x + dx;
          const ny = y + dy;

          if (
            nx < 0 || nx >= width ||
            ny < 0 || ny >= height
          ) continue;

          const neighbour = ny * width + nx;

          if (
            !background[neighbour] &&
            !visited[neighbour]
          ) {
            visited[neighbour] = true;
            component.push(neighbour);
            stack.push(neighbour);
          }
        }
      }
    }

    // Remove components that are too small
    if (component.length < minComponentSize) {
      for (const pixel of component) {
        background[pixel] = true;
      }
    }
  }

  let squares = "";

  // Generate pixel-art squares
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {

      const index = y * width + x;

      // Skip background pixels
      if (background[index]) continue;

      const brightness = data[index];

      // Map brightness to the appropriate theme palette
      let colorIndex;

      if (themeName === "light") {
        colorIndex = Math.floor(
          (255 - brightness) / 256 * colors.length
        );
      } else {
        colorIndex = Math.floor(
          brightness / 256 * colors.length
        );
      }

      colorIndex = Math.min(
        colorIndex,
        colors.length - 1
      );

const delay = (y * width + x) * 2;

squares += `
  <rect
    class="pixel"
    style="animation-delay: ${delay}ms"
    x="${x * 8}"
    y="${y * 8}"
    width="7"
    height="7"
    rx="2"
    fill="${colors[colorIndex]}"
  />
`;
    }
  }

  return squares;
}

// 5x7 pixel font
const pixelFont = {
  A: ["01110","10001","10001","11111","10001","10001","10001"],
  B: ["11110","10001","10001","11110","10001","10001","11110"],
  C: ["01111","10000","10000","10000","10000","10000","01111"],
  D: ["11110","10001","10001","10001","10001","10001","11110"],
  E: ["11111","10000","10000","11110","10000","10000","11111"],
  F: ["11111","10000","10000","11110","10000","10000","10000"],
  G: ["01111","10000","10000","10111","10001","10001","01111"],
  H: ["10001","10001","10001","11111","10001","10001","10001"],
  I: ["11111","00100","00100","00100","00100","00100","11111"],
  J: ["00111","00010","00010","00010","10010","10010","01100"],
  K: ["10001","10010","10100","11000","10100","10010","10001"],
  L: ["10000","10000","10000","10000","10000","10000","11111"],
  M: ["10001","11011","10101","10101","10001","10001","10001"],
  N: ["10001","11001","10101","10011","10001","10001","10001"],
  O: ["01110","10001","10001","10001","10001","10001","01110"],
  P: ["11110","10001","10001","11110","10000","10000","10000"],
  Q: ["01110","10001","10001","10001","10101","10010","01101"],
  R: ["11110","10001","10001","11110","10100","10010","10001"],
  S: ["01111","10000","10000","01110","00001","00001","11110"],
  T: ["11111","00100","00100","00100","00100","00100","00100"],
  U: ["10001","10001","10001","10001","10001","10001","01110"],
  V: ["10001","10001","10001","10001","10001","01010","00100"],
  W: ["10001","10001","10001","10101","10101","10101","01010"],
  X: ["10001","10001","01010","00100","01010","10001","10001"],
  Y: ["10001","10001","01010","00100","00100","00100","00100"],
  Z: ["11111","00001","00010","00100","01000","10000","11111"],
  " ": ["00000","00000","00000","00000","00000","00000","00000"],
  ".": ["00000","00000","00000","00000","00000","00110","00110"],
  "-": ["00000","00000","00000","11111","00000","00000","00000"],
  "_": ["00000","00000","00000","00000","00000","00000","11111"]
};

// Generate pixel-based text
function generatePixelText(text, startX, startY, size, color) {
  let output = "";

  const characters = text.toUpperCase();

  for (let i = 0; i < characters.length; i++) {
    const character = pixelFont[characters[i]] || pixelFont[" "];

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {

        if (character[row][col] === "1") {
          output += `
            <rect
              x="${startX + (i * 6 + col) * size}"
              y="${startY + row * size}"
              width="${size}"
              height="${size}"
              rx="1"
              fill="${color}"
            />
          `;
        }
      }
    }
  }

  return output;
}

// Generate contribution grid from GitHub data
function generateContributionGrid(themeName) {
  const colors = themes[themeName].squares;

  const weeks = githubData.contributions.calendar;
  const recentWeeks = weeks.slice(-42);

  let output = "";

  recentWeeks.forEach((week, x) => {
    week.contributionDays.forEach((day, y) => {

      const count = day.contributionCount;

      let level = 0;

      if (count >= 1) level = 1;
      if (count >= 3) level = 2;
      if (count >= 6) level = 3;
      if (count >= 10) level = 4;

      const colorIndex = Math.round(
        level / 4 * (colors.length - 1)
      );

      output += `
        <rect
          x="${x * 15}"
          y="${y * 15}"
          width="11"
          height="11"
          rx="2"
          fill="${colors[colorIndex]}"
          opacity="0.35"
        />
      `;
    });
  });

  return output;
}


function generateAboutCard(themeName) {
  const theme = themes[themeName];

  const entries = config.about || [];

  const lines = entries.map((entry, index) => {
    // Generate a consistent hash from the entry
    const hash = entry
      .split("")
      .reduce((sum, char) => sum + char.charCodeAt(0), 0)
      .toString(16)
      .padStart(6, "0")
      .slice(-6);

    const message = escapeXml(entry);

    return `
    <g transform="translate(0 ${index * 65})">
        <g
        class="commit"
        style="animation-delay:${index * 0.8}s">

        <circle
          cx="25"
          cy="15"
          r="7"
          fill="${theme.squares[3]}"
        />

        <text
          x="50"
          y="12"
          font-size="13"
          fill="${theme.secondary}"
          font-family="monospace">
          ${hash} ${index === 0 ? "(HEAD -> main)" : ""}
        </text>

        <text
          x="50"
          y="38"
          font-size="17"
          fill="${theme.text}"
          font-family="monospace">
          ${message}
        </text>

         </g>
      </g>
    `;
  }).join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="420"
     viewBox="0 0 1280 420">

  <style>
    .commit {
      opacity: 0;
      animation: commitAppear 0.8s ease forwards;
    }

    @keyframes commitAppear {
      from {
        opacity: 0;
        transform: translateY(12px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .cursor {
      animation: blink 1s step-end infinite;
    }

    @keyframes blink {
      50% {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .commit, .cursor {
        animation: none;
        opacity: 1;
      }
    }
  </style>

  <rect
    width="1280"
    height="420"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="55"
    font-size="26"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    About Me
  </text>

  <text
    x="40"
    y="90"
    font-size="15"
    fill="${theme.secondary}"
    font-family="monospace">
    $ git log --oneline --graph
  </text>

  <path
    d="M 25 125 V 365"
    stroke="${theme.squares[3]}"
    stroke-width="3"
    fill="none"
  />

  <g transform="translate(0 115)">
    ${lines}
  </g>

  <text
    x="40"
    y="395"
    font-size="15"
    fill="${theme.secondary}"
    font-family="monospace">
    $ _
  </text>

  <rect
    class="cursor"
    x="68"
    y="382"
    width="9"
    height="17"
    fill="${theme.squares[3]}"
  />

</svg>`;
}

function generateStackCard(themeName) {
  const theme = themes[themeName];

  const stack = (config.stack || []).slice(0, 16);

  // Match technology names to Simple Icons
  const iconMap = {
    "Python": "siPython",
    "C": "siC",
    "JavaScript": "siJavascript",
    "HTML": "siHtml5",
    "CSS": "siCss3",
    "Django": "siDjango",
    "MySQL": "siMysql",
    "Git": "siGit",
    "GitHub": "siGithub",
    "Node.js": "siNodedotjs",
    "React": "siReact",
    "Java": "siJava",
    "C++": "siCplusplus",
    "Bootstrap": "siBootstrap",
    "VS Code": "siVisualstudiocode",
    "Linux": "siLinux"
  };

  const tiles = stack.map((technology, index) => {
    const column = index % 8;
    const row = Math.floor(index / 8);

    const x = 40 + column * 150;
    const y = 115 + row * 85;

    const label = escapeXml(technology);

    const iconName = iconMap[technology];
    const icon = iconName ? SimpleIcons[iconName] : null;

    const iconSvg = icon
      ? `
        <svg
          x="12"
          y="17"
          width="30"
          height="30"
          viewBox="0 0 24 24">

          <path
            d="${icon.path}"
            fill="#${icon.hex}"
          />

        </svg>
      `
      : `
        <rect
          x="12"
          y="17"
          width="30"
          height="30"
          rx="6"
          fill="${theme.squares[index % theme.squares.length]}"
        />

        <text
          x="27"
          y="38"
          text-anchor="middle"
          font-size="17"
          fill="${theme.background}"
          font-family="monospace">
          ${escapeXml(technology.charAt(0))}
        </text>
      `;

return `
  <!-- Positioning group -->
  <g transform="translate(${x} ${y})">

    <!-- Animated group -->
    <g
      class="stack-tile"
      style="animation-delay:${index * 0.12}s">

      <rect
        width="135"
        height="65"
        rx="10"
        fill="${theme.border}"
      />

      ${iconSvg}

      <text
        x="50"
        y="39"
        font-size="13"
        fill="${theme.text}"
        font-family="monospace">
        ${label}
      </text>

    </g>

  </g>
`;
  }).join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="300"
     viewBox="0 0 1280 300">

  <style>
    .stack-tile {
      opacity: 0;
      animation: tileAppear 0.7s ease forwards;
    }

    @keyframes tileAppear {
      from {
        opacity: 0;
        transform: translateY(15px);
      }

      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .stack-tile {
        animation: none;
        opacity: 1;
      }
    }
  </style>

  <rect
    width="1280"
    height="300"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="55"
    font-size="24"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    Tech Stack
  </text>

  <text
    x="40"
    y="85"
    font-size="13"
    fill="${theme.secondary}"
    font-family="monospace">
    Tools and technologies I work with
  </text>

  ${
    stack.length > 0
      ? tiles
      : `<text
           x="40"
           y="165"
           font-size="18"
           fill="${theme.secondary}"
           font-family="monospace">
           [ADD_YOUR_TECHNOLOGIES_HERE]
         </text>`
  }

</svg>`;
}


function generateStatsCard(themeName) {
  const theme = themes[themeName];

  const stats = [
    {
      label: "Contributions",
      value: githubData.contributions.total
    },
    {
      label: "Pull Requests",
      value: githubData.contributions.pull_requests
    },
    {
      label: "Issues",
      value: githubData.contributions.issues
    },
    {
      label: "Stars Received",
      value: githubData.statistics.total_stars
    },
    {
      label: "Repositories",
      value: githubData.statistics.total_repositories
    }
  ];

  const maxValue = Math.max(
    ...stats.map(stat => Number(stat.value) || 0),
    1
  );

  const tiles = stats.map((stat, index) => {
    const x = 40 + index * 245;

    const barWidth = Math.max(
      0,
      (Number(stat.value) / maxValue) * 175
    );

    return `
      <g transform="translate(${x} 0)">

        <!-- Metric panel -->
        <rect
          x="0"
          y="0"
          width="215"
          height="230"
          rx="16"
          fill="${theme.border}"
          opacity="0.65"
        />

        <!-- Accent -->
        <rect
          x="20"
          y="20"
          width="35"
          height="7"
          rx="3"
          fill="${theme.squares[index % theme.squares.length]}"
        />

        <!-- Label -->
        <text
          x="20"
          y="75"
          font-size="21"
          fill="${theme.secondary}"
          font-family="monospace">
          ${escapeXml(stat.label)}
        </text>

        <!-- Value -->
        <text
          x="20"
          y="145"
          font-size="58"
          font-weight="bold"
          fill="${theme.text}"
          font-family="monospace">
          ${Number(stat.value) || 0}
        </text>

        <!-- Progress background -->
        <rect
          x="20"
          y="175"
          width="175"
          height="12"
          rx="6"
          fill="${theme.background}"
        />

        <!-- Progress bar -->
        <rect
          x="20"
          y="175"
          width="${barWidth}"
          height="12"
          rx="6"
          fill="${theme.squares[index % theme.squares.length]}"
        />

        <!-- Footer -->
        <text
          x="20"
          y="210"
          font-size="12"
          fill="${theme.secondary}"
          font-family="monospace">
          GITHUB PROFILE
        </text>

      </g>
    `;
  }).join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="420"
     viewBox="0 0 1280 420">

  <rect
    width="1280"
    height="420"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="65"
    font-size="30"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    GitHub Statistics
  </text>

  <text
    x="40"
    y="95"
    font-size="17"
    fill="${theme.secondary}"
    font-family="monospace">
    A snapshot of my GitHub activity
  </text>

  <g transform="translate(0 125)">
    ${tiles}
  </g>

</svg>`;
}


function generateLanguagesCard(themeName) {
  const theme = themes[themeName];

  const languages = Object.entries(
    githubData.languages || {}
  );

  const total = languages.reduce(
    (sum, [, size]) => sum + size,
    0
  );

  const palette = theme.squares;

  const languageData = languages
    .map(([name, size], index) => ({
      name,
      percentage: total > 0 ? (size / total) * 100 : 0,
      color: palette[index % palette.length]
    }))
    .sort((a, b) => b.percentage - a.percentage);

  let squares = "";

  for (let i = 0; i < 100; i++) {
    let cumulative = 0;
    let selected = null;

    for (const language of languageData) {
      cumulative += language.percentage;

      if (i < cumulative) {
        selected = language;
        break;
      }
    }

    const column = i % 10;
    const row = Math.floor(i / 10);

    const x = 50 + column * 25;
    const y = 110 + row * 25;

    squares += `
      <rect
        x="${x}"
        y="${y}"
        width="18"
        height="18"
        rx="3"
        fill="${selected ? selected.color : theme.border}"
      />
    `;
  }

  const legend = languageData.map((language, index) => {
    const x = 360;
    const y = 120 + index * 40;

    return `
      <g transform="translate(${x} ${y})">

        <rect
          width="13"
          height="13"
          rx="3"
          fill="${language.color}"
        />

        <text
          x="25"
          y="12"
          font-size="16"
          fill="${theme.text}"
          font-family="monospace">
          ${escapeXml(language.name)}
        </text>

        <text
          x="400"
          y="12"
          font-size="16"
          fill="${theme.secondary}"
          font-family="monospace">
          ${language.percentage.toFixed(1)}%
        </text>

      </g>
    `;
  }).join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="420"
     viewBox="0 0 1280 420">

  <rect
    width="1280"
    height="420"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="55"
    font-size="24"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    Programming Languages
  </text>

  ${squares}

  ${
    languageData.length > 0
      ? legend
      : `<text
           x="360"
           y="130"
           font-size="18"
           fill="${theme.secondary}"
           font-family="monospace">
           No language data available
         </text>`
  }

</svg>`;
}

function generateStreakCard(themeName) {
  const theme = themes[themeName];

  const calendar = githubData.contributions.calendar;

  const weeks = Array.isArray(calendar)
    ? calendar
    : calendar?.weeks || [];

  const days = weeks
    .flatMap(week => week.contributionDays || [])
    .sort((a, b) => a.date.localeCompare(b.date));

  const total = githubData.contributions.total || 0;

  // Calculate current streak
  let currentStreak = 0;

  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) {
      currentStreak++;
    } else if (i !== days.length - 1) {
      break;
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let runningStreak = 0;

  for (const day of days) {
    if (day.contributionCount > 0) {
      runningStreak++;
      longestStreak = Math.max(longestStreak, runningStreak);
    } else {
      runningStreak = 0;
    }
  }

  // Contribution intensity
  function getLevel(count) {
    if (count === 0) return theme.border;
    if (count <= 2) return theme.squares[1];
    if (count <= 5) return theme.squares[2];
    if (count <= 9) return theme.squares[3];

    return theme.squares[4] || theme.squares[3];
  }

  // Display the latest 53 weeks
  const visibleWeeks = weeks.slice(-53);

  let grid = "";

visibleWeeks.forEach((week, weekIndex) => {
  week.contributionDays.forEach((day, dayIndex) => {
    const x = 55 + weekIndex * 19;
    const y = 115 + dayIndex * 19;

      grid += `
        <rect
          x="${x}"
          y="${y}"
          width="13"
          height="13"
          rx="3"
          fill="${getLevel(day.contributionCount)}"
        />
      `;
    });
  });

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="330"
     viewBox="0 0 1280 330">

  <rect
    width="1280"
    height="330"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="45"
    font-size="24"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    Contribution Activity
  </text>

  <text
    x="40"
    y="75"
    font-size="14"
    fill="${theme.secondary}"
    font-family="monospace">
    ${total} contributions
  </text>

  <!-- Contribution calendar -->
  ${grid}

  <!-- Statistics -->
  <g transform="translate(55 275)">

    <text
      x="0"
      y="0"
      font-size="22"
      font-weight="bold"
      fill="${theme.text}"
      font-family="monospace">
      ${currentStreak}
    </text>

    <text
      x="0"
      y="23"
      font-size="13"
      fill="${theme.secondary}"
      font-family="monospace">
      Current streak
    </text>

    <text
      x="250"
      y="0"
      font-size="22"
      font-weight="bold"
      fill="${theme.text}"
      font-family="monospace">
      ${longestStreak}
    </text>

    <text
      x="250"
      y="23"
      font-size="13"
      fill="${theme.secondary}"
      font-family="monospace">
      Longest streak
    </text>

  </g>

</svg>`;
}

function generateProjectsHeading(themeName) {
  const theme = themes[themeName];

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="120"
     viewBox="0 0 1280 120">

  <rect
    width="1280"
    height="120"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="55"
    font-size="27"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    Featured Projects
  </text>

  <text
    x="40"
    y="85"
    font-size="14"
    fill="${theme.secondary}"
    font-family="monospace">
    Things I've built and worked on
  </text>

</svg>`;
}

function generateProjectCard(project, themeName) {
  const theme = themes[themeName];

  const name = escapeXml(project.name || "Untitled Project");
  const description = escapeXml(
    project.description || "No description provided."
  );

  // GitHub-style language colours
  const languageColors = {
    "Python": "#3572A5",
    "HTML": "#e34c26",
    "CSS": "#563d7c",
    "JavaScript": "#f1e05a",
    "TypeScript": "#3178c6",
    "Java": "#b07219",
    "C": "#555555",
    "C++": "#f34b7d",
    "C#": "#178600",
    "PHP": "#4F5D95",
    "Ruby": "#701516",
    "Go": "#00ADD8",
    "Swift": "#F05138",
    "Kotlin": "#A97BFF",
    "Dart": "#00B4AB",
    "Shell": "#89e051"
  };

  const languages = Array.isArray(project.languages)
    ? project.languages
    : project.language
      ? project.language.split(",").map(lang => lang.trim())
      : [];

  let languageX = 35;

  const languageItems = languages.map(language => {
    const color = languageColors[language] || theme.squares[3];

    const item = `
      <circle
        cx="${languageX + 6}"
        cy="125"
        r="6"
        fill="${color}"
      />

      <text
        x="${languageX + 22}"
        y="130"
        font-size="14"
        fill="${theme.text}"
        font-family="monospace">
        ${escapeXml(language)}
      </text>
    `;

    languageX += language.length * 8.5 + 40;

    return item;
  }).join("");

  const tags = (project.tags || [])
    .slice(0, 4)
    .map((tag, index) => `
      <g transform="translate(${35 + index * 145} 155)">
        <rect
          width="130"
          height="28"
          rx="8"
          fill="${theme.border}"
        />

        <text
          x="10"
          y="19"
          font-size="12"
          fill="${theme.secondary}"
          font-family="monospace">
          ${escapeXml(tag)}
        </text>
      </g>
    `)
    .join("");

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="620"
     height="220"
     viewBox="0 0 620 220">

  <rect
    width="620"
    height="220"
    rx="16"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="35"
    y="55"
    font-size="23"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    ${name}
  </text>

  <text
    x="35"
    y="95"
    font-size="15"
    fill="${theme.secondary}"
    font-family="monospace">
    ${description}
  </text>

  ${languageItems}

  ${tags}

  <text
    x="35"
    y="200"
    font-size="12"
    fill="${theme.secondary}"
    font-family="monospace">
    ${escapeXml(project.link || "")}
  </text>

</svg>`;
}

function generateLinksCard(themeName) {
  const theme = themes[themeName];

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="80"
     viewBox="0 0 1280 80">

  <rect
    width="1280"
    height="80"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="50"
    font-size="26"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    Find Me Online
  </text>

</svg>`;
}

function generateLinkButton(name, label, themeName) {
  const theme = themes[themeName];

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="260"
     height="65"
     viewBox="0 0 260 65">

  <rect
    width="260"
    height="65"
    rx="12"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="20"
    y="26"
    font-size="17"
    font-weight="bold"
    fill="${theme.text}"
    font-family="monospace">
    ${escapeXml(name)}
  </text>

  <text
    x="20"
    y="48"
    font-size="11"
    fill="${theme.secondary}"
    font-family="monospace">
    ${escapeXml(label)}
  </text>

</svg>`;
}

function generateFooter(themeName) {
  const theme = themes[themeName];

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="220"
     viewBox="0 0 1280 220">

  <style>
    .progress {
      stroke-dasharray: 900;
      stroke-dashoffset: 900;
      animation: load 4s ease-in-out infinite;
    }

    @keyframes load {
      0% {
        stroke-dashoffset: 900;
      }

      70%, 100% {
        stroke-dashoffset: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .progress {
        animation: none;
        stroke-dashoffset: 0;
      }
    }
  </style>

  <rect
    width="1280"
    height="220"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <text
    x="40"
    y="55"
    font-size="20"
    fill="${theme.text}"
    font-family="monospace">
    $ git push origin main
  </text>

  <rect
    x="40"
    y="90"
    width="900"
    height="12"
    rx="6"
    fill="${theme.border}"
  />

  <rect
    x="40"
    y="90"
    width="900"
    height="12"
    rx="6"
    fill="${theme.squares[3]}"
    stroke-dasharray="900"
    stroke-dashoffset="900"
    class="progress"
  />

  <text
    x="40"
    y="145"
    font-size="17"
    fill="${theme.secondary}"
    font-family="monospace">
    Everything up-to-date.
  </text>

  <text
    x="40"
    y="185"
    font-size="13"
    fill="${theme.secondary}"
    font-family="monospace">
    ${escapeXml(config.username)}@github:~$
  </text>

</svg>`;
}
function generateReadme() {
  const username = escapeXml(config.username);

    function picture(card, alt) {
    return `
    <img
    src="./profile/cards/${card}-dark.svg#gh-dark-mode-only"
    alt="${alt}"
    style="width:100%; max-width:100%; height:auto; display:block;">

    <img
    src="./profile/cards/${card}-light.svg#gh-light-mode-only"
    alt="${alt}"
    style="width:100%; max-width:100%; height:auto; display:block;">
    `;
    }

  let readme = `
${picture("header", "GitHub Profile Header")}

${picture("about", "About Me")}

${picture("stack", "Technology Stack")}

<table width="100%" style="table-layout:fixed;">
<tr>
<td width="50%" valign="top">
${picture("stats", "GitHub Statistics")}
</td>
<td width="50%" valign="top">
${picture("languages", "Programming Languages")}
</td>
</tr>
</table>

${picture("streak", "Contribution Activity")}

${picture("projects-heading", "Featured Projects")}

`;


// Generate project cards
const projects = (config.projects || []).slice(0, 4);

for (let i = 0; i < projects.length; i += 2) {
  readme += "<table><tr>";

  for (const project of projects.slice(i, i + 2)) {
    const index = projects.indexOf(project) + 1;
    const card = `project-${index}`;

    readme += `
<td width="50%">
<a href="${escapeXml(project.link || "#")}">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="./profile/cards/${card}-dark.svg">

    <source
      media="(prefers-color-scheme: light)"
      srcset="./profile/cards/${card}-light.svg">

    <img
      src="./profile/cards/${card}-light.svg"
      alt="${escapeXml(project.name || "Project")}"
      style="width:100%; max-width:100%; height:auto; display:block;">
  </picture>
</a>
</td>
`;
  }

  readme += "</tr></table>\n";
}
// Generate individually clickable social buttons

readme += `
${picture("links", "Find Me Online")}

<table width="100%">
<tr>
`;

const linkButtons = [
  { name: "github", value: config.links.github },
  { name: "linkedin", value: config.links.linkedin },
  { name: "email", value: config.links.email }
];

for (const link of linkButtons) {
  if (!link.value || link.value.startsWith("[YOUR_")) {
    continue;
  }

  let url = link.value;

  if (link.name === "email" && !url.startsWith("mailto:")) {
    url = `mailto:${url}`;
  }

  readme += `
<td width="33%" align="center">
<a href="${escapeXml(url)}">
<img
src="./profile/cards/link-${link.name}-dark.svg#gh-dark-mode-only"
alt="${link.name}"
width="260">

<img
src="./profile/cards/link-${link.name}-light.svg#gh-light-mode-only"
alt="${link.name}"
width="260">
</a>
</td>
`;
}

readme += `
</tr>
</table>

${picture("footer", "Terminal Footer")}
`;

  return readme
    .replace(/^ {1,}/gm, "")
    .trim() + "\n";
}

// Generate header SVG
async function generateHeader(themeName) {
  const theme = themes[themeName];

  const name = escapeXml(
    config.name || githubData.profile.name || "[YOUR_NAME]"
  );

  const role = escapeXml(config.role);
  const location = escapeXml(config.location);

  const avatar = await generatePixelAvatar(themeName);

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280"
     height="420"
     viewBox="0 0 1280 420">

  <style>
    .pixel {
      opacity: 0;
      animation: pixelBuild 12s infinite both;
    }

    @keyframes pixelBuild {
      0% {
        opacity: 0;
      }

      35% {
        opacity: 1;
      }

      88% {
        opacity: 1;
      }

      100% {
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .pixel {
        animation: none;
        opacity: 1;
      }
    }
  </style>

  <!-- Main background -->
  <rect
    width="1280"
    height="420"
    rx="20"
    fill="${theme.background}"
    stroke="${theme.border}"
    stroke-width="2"
  />

  <!-- Pixel avatar -->
  <g transform="translate(40 100)">
    ${avatar}
  </g>

  <!-- Contribution graph -->
  <g transform="translate(430 35)">
    ${generateContributionGrid(themeName)}
  </g>

  <!-- Pixel name -->
  <g>
    ${generatePixelText(name, 430, 145, 8, theme.text)}
  </g>

  <!-- Role and location -->
  <g transform="translate(430 255)">

    <text
      x="0"
      y="0"
      font-size="25"
      fill="${theme.secondary}"
      font-family="monospace">
      ${role}
    </text>

    <text
      x="0"
      y="45"
      font-size="21"
      fill="${theme.secondary}"
      font-family="monospace">
      ${location}
    </text>

  </g>

  <!-- GitHub username -->
  <g transform="translate(430 330)">
    <text
      font-size="16"
      fill="${theme.secondary}"
      font-family="monospace">
      github.com/${escapeXml(config.username)}
    </text>
  </g>

</svg>`;
}


// Generate both themes
for (const theme of ["light", "dark"]) {
  const svg = await generateHeader(theme);

  await fs.writeFile(
    `profile/cards/header-${theme}.svg`,
    svg
  );
    const aboutSvg = generateAboutCard(theme);

  await fs.writeFile(
    `profile/cards/about-${theme}.svg`,
    aboutSvg
  );
    const stackSvg = generateStackCard(theme);

  await fs.writeFile(
    `profile/cards/stack-${theme}.svg`,
    stackSvg
  );
    const statsSvg = generateStatsCard(theme);

  await fs.writeFile(
    `profile/cards/stats-${theme}.svg`,
    statsSvg
  );
    const languagesSvg = generateLanguagesCard(theme);

  await fs.writeFile(
    `profile/cards/languages-${theme}.svg`,
    languagesSvg
  );
    const streakSvg = generateStreakCard(theme);

  await fs.writeFile(
    `profile/cards/streak-${theme}.svg`,
    streakSvg
  );
    // Projects heading
  const projectsHeading = generateProjectsHeading(theme);

  await fs.writeFile(
    `profile/cards/projects-heading-${theme}.svg`,
    projectsHeading
  );

  // Individual project cards
  const projects = (config.projects || []).slice(0, 4);

  for (let i = 0; i < projects.length; i++) {
    const projectSvg = generateProjectCard(
      projects[i],
      theme
    );

    await fs.writeFile(
      `profile/cards/project-${i + 1}-${theme}.svg`,
      projectSvg
    );

  }
    // Social links
  const linksSvg = generateLinksCard(theme);

  await fs.writeFile(
    `profile/cards/links-${theme}.svg`,
    linksSvg
  );
  const linkButtons = [
  {
    name: "github",
    title: "GitHub",
    label: "Visit GitHub Profile"
  },
  {
    name: "linkedin",
    title: "LinkedIn",
    label: "Visit LinkedIn Profile"
  },
  {
    name: "email",
    title: "Email",
    label: "Email: faizalam45902@gmail.com"
  }
];

for (const button of linkButtons) {
  const svg = generateLinkButton(
    button.title,
    button.label,
    theme
  );

  await fs.writeFile(
    `profile/cards/link-${button.name}-${theme}.svg`,
    svg
  );
}
    const footerSvg = generateFooter(theme);

  await fs.writeFile(
    `profile/cards/footer-${theme}.svg`,
    footerSvg
  );
}
const readme = generateReadme();

await fs.writeFile("README.md", readme);

console.log("README.md generated successfully!");

console.log("SVG cards generated successfully!");