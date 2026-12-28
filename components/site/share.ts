import "server-only";
import { getProfile, getSite } from "@/lib/data";
import { word } from "@/lib/collections";
import { shareImage } from "@/lib/url";

export async function homeImage() {
  const [p, site] = await Promise.all([getProfile(), getSite()]);
  return shareImage("home", "", p.name, p.role, p.headline, p.photo, word(site, "mainColor"), word(site, "sparkColor"));
}
