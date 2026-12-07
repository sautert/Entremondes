<script lang="ts">
	interface Props {
		/** Le nom et l'avatar Discord, repris à chaque connexion. */
		account: { name: string; image: string | null };
	}

	let { account }: Props = $props();
</script>

<div class="account">
	{#if account.image}
		<img src={account.image} alt="" width="24" height="24" />
	{/if}
	<span>{account.name}</span>
	<form method="post" action="/connexion?/deconnexion">
		<button>Se déconnecter</button>
	</form>
</div>

<style>
	.account {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin-left: auto;
	}
	img {
		border-radius: 50%;
	}
</style>
