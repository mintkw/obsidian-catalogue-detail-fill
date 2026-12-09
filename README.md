# Book detail fill

Use an Obsidian vault as a catalogue of items such as books read or movies watched. This plugin can quickly add to a file details such as author, summary, and page count, using values retrieved from a user-supplied link to a page on a supported cataloguing platform (only Goodreads as of now). 

The plugin is run via a command which prompts the user to input the link they wish to use.

Note that this plugin has not been submitted to the Obsidian community plugin list.

## Options

Details that are retrieved from a Goodreads link. Each detail can be toggled in the settings pane to exclude or include it.

Detail | Description
-|-
Title | Title of the work. Used to rename the file.
Author(s) | Author(s) of the work. Added to the file frontmatter.
Cover | URL to the work's cover image. Added to file frontmatter, with an option to embed it in the file body using a customisable template.
Summary | Description of the work. Added to the file body using a customisable template.
Original title | Original title of the work. Added to the file frontmatter.
Publication year | Year of the work's first publication in any language. Added to the file frontmatter.
Page count | Number of pages in the book. Added to the file frontmatter.

## Installation
Open the Releases page. From the latest release, download `main.js`, `styles.css`, `manifest.json` into your vault at `VaultFolder/.obsidian/plugins/catalogue-detail-fill/`.


## Example usage
Turn a note into an information page for a book:

- Find a Goodreads page for the specific book edition you want to use and copy its link.
- Open the file you want to use.
- Open the Obsidian command palette.
- Select the command called 'Catalogue detail fill: Fill from online catalogue'.
- Paste the Goodreads link in the text box and press enter.

It may take several seconds for the note to be updated, as requesting the webpage's resources may take some time.