# Bowtie Studio

A static bowtie diagram generator for the browser. Import a local JSON or text file, read individual ties and export printable vector diagrams. The example describes a fictional water tank.

## Publish on GitHub Pages

1. Create a repository such as `bowtie-studio`. A public repository works with GitHub Free.
2. Extract this ZIP on your computer. Upload the files inside it to the top level of the repository. Keep `index.html`, all the stylesheets and all the JavaScript files together. Commit the files to `main`.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select **main** and **/ (root)**, then select **Save**. If you use another branch, select that branch instead.
5. Once GitHub finishes deployment, use **Visit site** on the Pages settings screen.

No build step, package installation, external fonts, API keys or server are required. All page resources use relative paths so the site can be hosted in a project subdirectory. You can also open the included HTML entry file directly on your computer.

See [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Use your own data

Keep confidential files outside the repository. Files published to GitHub Pages can be public. The included .gitignore is only a convenience for local Git users. Always review the files before uploading them through GitHub.

1. Select **Import JSON** and **Open file**, or paste the JSON into the editor.
2. Select **Generate diagram**. The page processes the data in the browser. Reloading restores the example.
3. Use **Large view** and **Prev** or **Next** to check each tie. Use **Full bowtie** for the complete diagram, or **Read paths** to review the text.
4. Select a poster size and use **Poster PDF** for a one-sheet vector PDF. Use **A3 · One tie per page** for individual paths. On narrower screens the A3 option is in **More downloads**.
5. Review the displayed labels, connections and barrier status before printing. The generator checks the structure of your data. Engineering approval is separate.

## Edit the source

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and control labels |
| `style.css` and `responsive.css` | Screen layout, toolbar, mobile and print styles |
| `app.js` | File import, view switching, zoom and downloads |
| `engine.js` | Input validation, placement, wrapping, connectors and SVG |
| `pdf.js` | One-page and multipage PDF output |
| `example.js` | Public example and its title |
| `fonts.css` and `fonts.js` | Embedded Bowtie Sans fonts and text measurements |
| `OFL.txt` | Font license for Bowtie Sans, adapted from Roboto with a right-arrow glyph |

Keep the script order in the HTML file. The example shows the input schema. Each barrier has a name and a status of `active` or `missing`. A left escalation factor specifies `target_threat` and `target_barrier`. A right escalation factor uses `target_consequence` and `target_barrier`. Use the exact names of the corresponding entries so every factor matches a single barrier.

## Checking escalation factors

If a barrier reference differs from the names on a single matching path, the import dialog displays the unmatched text and the existing barriers on that path. Review the suggested link. Choose **Use barrier and generate** to update only that reference, or **Back to JSON** to edit the input. Use **More downloads** and **Download JSON** to keep the corrected file. The original file on your computer remains unchanged.

The PDF font includes subscript two, square units, the greater-than-or-equal sign and the right arrow used in process labels. Diagram connectors have no arrowheads.
