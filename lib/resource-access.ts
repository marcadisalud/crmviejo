import { allowedMenu } from "./menu";
import { findListing } from "./listings";
import type { ResourceKey } from "./resources";
import { resources } from "./resources";

export async function resourceMenu(userId: number, section: ResourceKey) {
  const menu = await allowedMenu(userId);
  return menu.find(item => findListing(item)?.table === resources[section].table) ?? null;
}
