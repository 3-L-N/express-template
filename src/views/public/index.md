---
title: Home
description: This page has stuff on it
---

- [Open private page (granted)](/private-page?access=granted)
- [Open private page (denied)](/private-page?access=denied)

Thanks for visiting [The Markdown Guide](https://www.markdownguide.org)!

This Markdown cheat sheet provides a quick overview of all the Markdown syntax elements. It can’t cover every edge case, so if you need more information about any of these elements, refer to the reference guides for [basic syntax](https://www.markdownguide.org/basic-syntax/) and [extended syntax](https://www.markdownguide.org/extended-syntax/).

## Basic Syntax

These are the elements outlined in John Gruber’s original design document. All Markdown applications support these elements.

### Heading

# H1

## H2

### H3

### Bold

**bold text**

### Italic

_italicized text_

### Blockquote

> A short paragraph with a quote
>
> lol

### Ordered List

1. First item
2. Second item
3. Third item

### Unordered List

- First item
- Second item
- Third item

### Code

`code`

### Horizontal Rule

---

### Link

[Markdown Guide](https://www.markdownguide.org)
<!--
### Image

![alt text](/image/cat.jpg)
-->

### HTML Figure

This is done by including HTML tags in the markdown

<figure>
    <img src="/image/cat.jpg"
         alt="grey cat with green eyes is looking at you">
    <figcaption>The cat knows what you did.</figcaption>
</figure>

## Extended Syntax

These elements extend the basic syntax by adding additional features. Not all Markdown applications support these elements.

### Table

| Syntax    | Description |
| --------- | ----------- |
| Header    | Title       |
| Paragraph | Text        |

### Fenced Code Block

```js
{
  "firstName": "John",
  "lastName": "Smith",
  "age": 25
}

// This is a super duper very long line which will cause this box to be scrollable
```

### Strikethrough

~~The world is flat.~~
