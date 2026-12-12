<script lang="ts">
    let {
        imgUrl,
        title,
        author,
    }: {
        imgUrl: string;
        title: string;
        author: string;
    } = $props();
</script>

<div class="cdf-search-result">
    <img src={imgUrl} alt="{title}-cover-image">
    <div class="book-content">
        <div class="title">{title}</div>
        <div class="author">by {author}</div>
    </div>
</div>