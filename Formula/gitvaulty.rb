class Gitvaulty < Formula
  desc "Git-backed secret access control for teams and agents"
  homepage "https://github.com/divB0/gitvaulty"
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-4.4.0.tgz"
  sha256 "89c680d56d4f2175abbd69e303ef472fba1f811e7bbd9ac53e3cdc89f2151b4c"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/gitvaulty --version")
    assert_match "Git-backed secrets for humans.", shell_output("#{bin}/gitvaulty --help")
  end
end
