
const { chromium } = require("playwright");

async function testSharedPage() {
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();

    const url =
      "https://chatgpt.com/share/6b2026a6-c2fc-83ee-adf7-c6530e0b98bf";

    console.log("Opening public ChatGPT share page...");

    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await page.waitForTimeout(8000);


const messages = await page
  .locator('ol[data-conversation-transcript]')
  .evaluate((transcript) => {
    return [...transcript.children].map((message, index) => {
      const elements = [message, ...message.querySelectorAll("*")];

      return {
        index,
        tag: message.tagName,
        attributes: Object.fromEntries(
          [...message.attributes].map((attr) => [
            attr.name,
            attr.value,
          ])
        ),
        text: message.innerText?.slice(0, 500),
        descendants: elements.slice(0, 20).map((el) => ({
          tag: el.tagName,
          attributes: Object.fromEntries(
            [...el.attributes].map((attr) => [
              attr.name,
              attr.value,
            ])
          ),
          text: el.children.length === 0
            ? el.innerText?.slice(0, 120)
            : undefined,
        })),
      };
    });
  });

const assistantDiagnostic = await page
  .locator('li[data-message-role="assistant"]')
  .evaluateAll((messages) =>
    messages.map((message) => ({
      textLength: message.innerText.length,
      markdownRoot: !!message.querySelector(
        "div[data-assistant-markdown-root]"
      ),
      matchingElements: [...message.querySelectorAll("*")]
        .filter((el) =>
          [...el.attributes].some((attr) =>
            attr.name.startsWith("data-")
          )
        )
        .map((el) => ({
          tag: el.tagName,
          attributes: [...el.attributes]
            .filter((attr) => attr.name.startsWith("data-"))
            .map((attr) => attr.name),
        }))
        .slice(0, 40),
    }))
  );

console.log("\n--- ASSISTANT SELECTOR DIAGNOSTIC ---");
console.log(JSON.stringify(assistantDiagnostic, null, 2));

console.log("\n--- INDIVIDUAL TRANSCRIPT MESSAGES ---");
console.log(JSON.stringify(messages, null, 2));

const transcriptTree = await page.locator("main").evaluate((main) => {
  function inspect(element, depth = 0) {
    if (depth > 9) return null;

    const attributes = [...element.attributes]
      .filter((attr) =>
        attr.name.startsWith("data-") ||
        ["role", "aria-label"].includes(attr.name)
      )
      .reduce((result, attr) => {
        result[attr.name] = attr.value;
        return result;
      }, {});

    return {
      tag: element.tagName,
      attributes,
      className: element.className?.toString().slice(0, 150),
      childCount: element.children.length,
      text: element.innerText?.slice(0, 120),
      children: [...element.children]
        .map((child) => inspect(child, depth + 1))
        .filter(Boolean),
    };
  }

  return inspect(main);
});

console.log("\n--- TRANSCRIPT STRUCTURE ---");
console.log(JSON.stringify(transcriptTree, null, 2));




const messageElements = await page.locator("body").evaluate((body) => {
  return [...body.querySelectorAll("*")]
    .filter((el) =>
      el.hasAttribute("data-message-author-role") ||
      el.hasAttribute("data-testid") ||
      el.tagName === "ARTICLE"
    )
    .map((el) => ({
      tag: el.tagName,
      author: el.getAttribute("data-message-author-role"),
      testId: el.getAttribute("data-testid"),
      text: el.innerText?.slice(0, 250),
    }))
    .filter((item) => item.text);
});

console.log("\n--- MESSAGE IDENTIFIERS ---");
console.log(JSON.stringify(messageElements, null, 2));


    const title = await page.title();
    const bodyText = await page.locator("body").innerText();

    
const messageStructure = await page.locator("p").evaluateAll((paragraphs) =>
  paragraphs.map((p, index) => ({
    index,
    text: p.innerText,
    parent: p.parentElement?.tagName,
    grandparent: p.parentElement?.parentElement?.tagName,
    greatGrandparent:
      p.parentElement?.parentElement?.parentElement?.tagName,
  }))
);

console.log("\n--- MESSAGE PARAGRAPHS ---");
console.log(JSON.stringify(messageStructure, null, 2));

  } catch (error) {
    console.error("Browser test failed:", error);
  } finally {
    await browser.close();
  }
}

testSharedPage();
