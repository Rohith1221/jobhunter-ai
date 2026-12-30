import "./style.css";
import "./shell.css";
import { GeistSans } from "geist/font/sans";
import Shell from "../components/shell";
export const metadata = {
	title: "JobHunter AI",
	description: "Your AI-powered job search workspace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" className={GeistSans.variable} suppressHydrationWarning>
			<head>
				<script>{`try{var t=JSON.parse(localStorage.getItem('jh:theme'));document.documentElement.dataset.theme=!t||t==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):t}catch{}`}</script>
			</head>
			<body>
				<Shell>{children}</Shell>
			</body>
		</html>
	);
}

import "./product.css";
