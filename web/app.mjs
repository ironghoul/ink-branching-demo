import { scenarios, createSession } from "./session.mjs";

const output = document.querySelector("#output");
const choices = document.querySelector("#choices");
const scenarioSelect = document.querySelector("#scenario");
const restartButton = document.querySelector("#restart");
const status = document.querySelector("#status");
let compiledStory;
let story;

function showError(error) {
  console.error(error);
  choices.replaceChildren();
  status.textContent = "Could not run the guide. Check the browser console and server terminal.";
}

function render() {
  choices.replaceChildren();
  while (story.canContinue) {
    const text = story.Continue().trim();
    if (text) {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      output.append(paragraph);
    }
  }
  for (const choice of story.currentChoices) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = choice.text;
    button.addEventListener("click", () => {
      if (!button.isConnected) return;
      try {
        story.ChooseChoiceIndex(choice.index);
        render();
      } catch (error) {
        showError(error);
      }
    });
    choices.append(button);
  }
  status.textContent = story.currentChoices.length ? "Choose your next step." : "Investigation finished.";
}

function start() {
  try {
    output.replaceChildren();
    choices.replaceChildren();
    story = null;
    story = createSession(compiledStory, scenarios[Number(scenarioSelect.value)]);
    render();
  } catch (error) {
    showError(error);
  }
}

async function load() {
  try {
    const response = await fetch("./story.json");
    if (!response.ok) throw new Error(`Story request failed: HTTP ${response.status}`);
    compiledStory = await response.json();
    scenarios.forEach((scenario, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = scenario.name;
      scenarioSelect.append(option);
    });
    restartButton.addEventListener("click", start);
    scenarioSelect.addEventListener("change", start);
    scenarioSelect.disabled = false;
    restartButton.disabled = false;
    start();
  } catch (error) {
    showError(error);
  }
}

load();
